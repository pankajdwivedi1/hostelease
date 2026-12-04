"use client";

import React, { useState, useEffect } from "react";
import { showToast, showPrompt } from "@/lib/toast";
import { RefreshCw, Zap, X, Database, Loader2, ShieldCheck } from "lucide-react";

// ⚡ LIVE SWITCH COMPONENT (SUPABASE ↔ RAILWAY)

const LiveDbSwitch = () => {

    const [source, setSource] = useState<'RAILWAY' | 'SUPABASE' | 'MONGODB' | null>(null);

    const [loading, setLoading] = useState(false);



    useEffect(() => {

        fetch('/api/admin/active-db')

            .then(res => {

                if (!res.ok) return { source: 'RAILWAY' as const };

                const contentType = res.headers.get("content-type");

                if (!contentType || !contentType.includes("application/json")) {

                    return { source: 'RAILWAY' as const };

                }

                return res.json();

            })

            .then(data => setSource(data?.source || 'RAILWAY'))

            .catch(() => {

                setSource('RAILWAY');

            });

    }, []);



    const toggle = async () => {

        if (!source) return;

        const newSource = source === 'RAILWAY' ? 'SUPABASE' : 'RAILWAY';

        

        // ⚠️ Enforce Typed Affirmation

        const doubleCheck = await showPrompt(`⚠️ WARNING: YOU ARE ABOUT TO SWITCH GLOBAL ACTIVE DATABASE TO ${newSource} FOR ALL USERS.\n\nTo confirm, type the word "SWITCH" below:`);

        if (doubleCheck !== "SWITCH") {

            showToast("Database switch aborted.", "warning");

            return;

        }



        setLoading(true);

        try {

            const res = await fetch('/api/admin/active-db', {

                method: 'POST',

                body: JSON.stringify({ source: newSource }),

                headers: { 'Content-Type': 'application/json' }

            });

            const data = await res.json();

            if (data.success) {

                setSource(data.source);

                

                // Write Audit Log

                await fetch('/api/super-admin/audit-logs', {

                    method: 'POST',

                    headers: { 'Content-Type': 'application/json' },

                    body: JSON.stringify({

                        action: "SWITCH_ACTIVE_DB",

                        details: `Switched global active database source to ${newSource}`,

                        user: "Super Admin"

                    })

                });



                localStorage.clear();

                showToast(`Switched active database to ${data.source}`, "success");

                setTimeout(() => window.location.reload(), 1500);

            } else {

                showToast("Failed: " + data.error, "error");

            }

        } catch (e: any) {

            showToast("Error: " + e.message, "error");

        } finally {

            setLoading(false);

        }

    };



    if (!source) return <span className="text-[10px] text-gray-400 font-bold tracking-widest uppercase">Loading DB...</span>;



    return (

        <button

            onClick={toggle}

            disabled={loading}

            title={`Current Active DB: ${source}. Click to switch to ${source === 'RAILWAY' ? 'SUPABASE' : 'RAILWAY'}`}

            className={`h-7 sm:h-11 px-2 sm:px-4 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider sm:tracking-widest transition-all border shadow-xs active:scale-95 flex items-center gap-1 sm:gap-1.5 justify-center text-center w-full sm:w-auto ${

                source === 'RAILWAY'

                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'

                    : 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100'

            }`}

        >

            {loading ? 'Switching...' : (

                <>

                    <span className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${source === 'RAILWAY' ? 'bg-emerald-500 animate-pulse' : 'bg-orange-500 animate-pulse'}`}></span>

                    <span>{source === 'RAILWAY' ? 'RAILWAY' : 'SUPABASE'}</span>

                </>

            )}

        </button>

    );

};



// ⚡ SYNC DATABASES COMPONENT (SUPABASE ↔ RAILWAY)

const SyncDbButton = () => {

    const [showModal, setShowModal] = useState(false);

    const [syncing, setSyncing] = useState(false);

    const [direction, setDirection] = useState<'TWO_WAY' | 'RAILWAY_TO_SUPABASE' | 'SUPABASE_TO_RAILWAY'>('TWO_WAY');



    const handleSync = async () => {

        setSyncing(true);

        try {

            const res = await fetch('/api/admin/sync-db', {

                method: 'POST',

                headers: { 'Content-Type': 'application/json' },

                body: JSON.stringify({ direction })

            });

            const data = await res.json();



            if (data.success) {

                showToast(data.message || "Databases synced successfully!", "success");

                

                // Write Audit Log

                await fetch('/api/super-admin/audit-logs', {

                    method: 'POST',

                    headers: { 'Content-Type': 'application/json' },

                    body: JSON.stringify({

                        action: "SYNC_DATABASES",

                        details: `Executed database sync (${direction}) between Supabase and Railway`,

                        user: "Super Admin"

                    })

                });



                setShowModal(false);

            } else {

                showToast("Sync failed: " + (data.error || "Unknown error"), "error");

            }

        } catch (e: any) {

            showToast("Error executing sync: " + e.message, "error");

        } finally {

            setSyncing(false);

        }

    };



    return (

        <div className="relative w-full sm:w-auto flex justify-center">

            <button

                onClick={() => setShowModal(!showModal)}

                disabled={syncing}

                title="Sync data between Railway and Supabase PostgreSQL"

                className="h-7 sm:h-11 px-2 sm:px-4 bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider sm:tracking-widest transition-all shadow-xs active:scale-95 flex items-center gap-1 sm:gap-1.5 justify-center text-center w-full sm:w-auto"

            >

                <Zap className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-purple-600 animate-pulse" />

                <span>{syncing ? 'Syncing...' : 'Sync DB'}</span>

            </button>



            {showModal && (

                <>

                    {/* Transparent Click-outside overlay (NO dark background screen) */}

                    <div 

                        className="fixed inset-0 z-40 bg-transparent" 

                        onClick={() => !syncing && setShowModal(false)}

                    />



                    {/* Floating Dropdown Card: centered inset-x-3 on mobile, absolute right-0 on desktop */}

                    <div className="fixed inset-x-3 top-24 sm:top-auto sm:inset-x-auto sm:absolute sm:right-0 sm:mt-2 z-50 bg-white rounded-2xl w-auto sm:w-96 max-w-md sm:max-w-none p-4 shadow-2xl border border-purple-200 space-y-3 animate-in fade-in zoom-in-95 duration-150">

                        <div className="flex items-center justify-between border-b pb-2">

                            <div className="flex items-center gap-2">

                                <Database className="w-4 h-4 text-purple-600 shrink-0" />

                                <h3 className="font-black text-gray-900 text-xs uppercase tracking-wide">Live Database Sync Tool</h3>

                            </div>

                            <button 

                                onClick={() => !syncing && setShowModal(false)} 

                                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg transition-colors"

                            >

                                <X className="w-4 h-4" />

                            </button>

                        </div>



                        <p className="text-[11px] text-gray-600 font-medium leading-normal">

                            Sync live datasets (students, attendance, gate passes, settings) between <strong>Supabase</strong> and <strong>Railway PostgreSQL</strong>.

                        </p>



                        <div className="space-y-1.5">

                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Select Sync Direction:</label>

                            <div className="grid grid-cols-1 gap-1.5">

                                <button

                                    type="button"

                                    onClick={() => setDirection('TWO_WAY')}

                                    className={`p-2 rounded-xl border text-left text-xs font-bold transition-all flex items-center gap-2 ${

                                        direction === 'TWO_WAY'

                                            ? 'border-purple-500 bg-purple-50 text-purple-900 ring-1 ring-purple-300'

                                            : 'border-gray-200 hover:border-gray-300 text-gray-700'

                                    }`}

                                >

                                    <span className="w-2 h-2 rounded-full bg-purple-600 shrink-0"></span>

                                    <div>

                                        <div className="font-extrabold text-[11px]">🔄 Two-Way Full Sync</div>

                                        <div className="text-[9px] text-gray-500 font-normal">Make both databases 100% equal.</div>

                                    </div>

                                </button>



                                <button

                                    type="button"

                                    onClick={() => setDirection('RAILWAY_TO_SUPABASE')}

                                    className={`p-2 rounded-xl border text-left text-xs font-bold transition-all flex items-center gap-2 ${

                                        direction === 'RAILWAY_TO_SUPABASE'

                                            ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-300'

                                            : 'border-gray-200 hover:border-gray-300 text-gray-700'

                                    }`}

                                >

                                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>

                                    <div>

                                        <div className="font-extrabold text-[11px]">🟢 Railway ➔ Supabase</div>

                                        <div className="text-[9px] text-gray-500 font-normal">Copy Railway records to Supabase.</div>

                                    </div>

                                </button>



                                <button

                                    type="button"

                                    onClick={() => setDirection('SUPABASE_TO_RAILWAY')}

                                    className={`p-2 rounded-xl border text-left text-xs font-bold transition-all flex items-center gap-2 ${

                                        direction === 'SUPABASE_TO_RAILWAY'

                                            ? 'border-orange-500 bg-orange-50 text-orange-900 ring-1 ring-orange-300'

                                            : 'border-gray-200 hover:border-gray-300 text-gray-700'

                                    }`}

                                >

                                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shrink-0"></span>

                                    <div>

                                        <div className="font-extrabold text-[11px]">🟠 Supabase ➔ Railway</div>

                                        <div className="text-[9px] text-gray-500 font-normal">Copy Supabase records to Railway.</div>

                                    </div>

                                </button>

                            </div>

                        </div>



                        <div className="flex items-center justify-end gap-2 pt-2 border-t">

                            <button

                                type="button"

                                disabled={syncing}

                                onClick={() => setShowModal(false)}

                                className="px-3 py-1.5 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-all"

                            >

                                Cancel

                            </button>

                            <button

                                type="button"

                                disabled={syncing}

                                onClick={handleSync}

                                className="px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-white bg-purple-600 hover:bg-purple-700 active:scale-95 rounded-xl shadow-md transition-all flex items-center gap-1.5"

                            >

                                {syncing ? (

                                    <>

                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />

                                        <span>Syncing...</span>

                                    </>

                                ) : (

                                    <>

                                        <Zap className="w-3.5 h-3.5" />

                                        <span>Start Sync</span>

                                    </>

                                )}

                            </button>

                        </div>

                    </div>

                </>

            )}

        </div>

    );

};



// ⚡ BULK FACE EMBEDDINGS GENERATOR COMPONENT (PRE-CALCULATE ALL VECTOR DESCRIPTORS)

const GenerateEmbeddingsButton = () => {

    const [isGenerating, setIsGenerating] = useState(false);

    const [progressStatus, setProgressStatus] = useState("");

    const [processedCount, setProcessedCount] = useState(0);

    const [totalMissing, setTotalMissing] = useState(0);



    const handleGenerateEmbeddings = async () => {

        try {

            setIsGenerating(true);

            setProgressStatus("Checking student face vectors...");



            // 1. Fetch missing students list

            const checkRes = await fetch("/api/admin/generate-face-descriptors");

            const checkData = await checkRes.json();



            if (!checkData.success) {

                throw new Error(checkData.error || "Failed to query missing vectors");

            }



            const missing = checkData.missingStudents || [];

            if (missing.length === 0) {

                showToast("🎉 All student face vectors are 100% pre-calculated!", "success");

                setIsGenerating(false);

                return;

            }



            setTotalMissing(missing.length);

            setProgressStatus(`Found ${missing.length} missing vectors. Loading AI face model...`);



            // 2. Load face-api models dynamically

            const faceMatching = await import("@/lib/faceMatching");

            await faceMatching.loadFaceApiModels(true);



            // 3. Process missing students in batches

            let batchUpdates: any[] = [];

            let currentProcessed = 0;

            let totalSaved = 0;



            for (const student of missing) {

                currentProcessed++;

                setProcessedCount(currentProcessed);

                setProgressStatus(`Processing ${currentProcessed}/${missing.length}: ${student.name}`);



                if (student.profilePicture) {

                    try {

                        const img = await faceMatching.loadImage(student.profilePicture);

                        const res = await faceMatching.detectFace(img, true);

                        if (res && res.descriptor) {

                            batchUpdates.push({

                                studentId: student.id,

                                firebaseUID: student.firebaseUID,

                                faceDescriptor: Array.from(res.descriptor)

                            });

                        }

                    } catch (err) {

                        console.warn(`Could not extract face descriptor for ${student.name}`);

                    }

                }



                // Push updates in batches of 15

                if (batchUpdates.length >= 15 || currentProcessed === missing.length) {

                    if (batchUpdates.length > 0) {

                        setProgressStatus(`Saving ${batchUpdates.length} face vectors to Railway & Supabase...`);

                        const saveRes = await fetch("/api/admin/generate-face-descriptors", {

                            method: "POST",

                            headers: { "Content-Type": "application/json" },

                            body: JSON.stringify({ updates: batchUpdates })

                        });

                        const saveData = await saveRes.json();

                        if (saveData.success) {

                            totalSaved += saveData.updatedCount || batchUpdates.length;

                        }

                        batchUpdates = [];

                    }

                }

            }



            showToast(`🎉 Pre-calculated and saved ${totalSaved} face vectors! Instant <30ms verification ready.`, "success");

        } catch (error: any) {

            console.error("Error generating face embeddings:", error);

            showToast("Embedding generation error: " + (error.message || "Failed"), "error");

        } finally {

            setIsGenerating(false);

            setProgressStatus("");

            setProcessedCount(0);

            setTotalMissing(0);

        }

    };



    return (

        <button

            onClick={handleGenerateEmbeddings}

            disabled={isGenerating}

            title="Pre-calculate 128-D face embeddings for all students to enable instant <30ms verification"

            className="h-7 sm:h-11 px-2 sm:px-4 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider sm:tracking-widest transition-all shadow-xs active:scale-95 flex items-center gap-1 sm:gap-1.5 justify-center text-center w-full sm:w-auto"

        >

            {isGenerating ? (

                <>

                    <Loader2 className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 animate-spin text-emerald-600" />

                    <span>{processedCount > 0 ? `${processedCount}/${totalMissing}` : "Loading AI..."}</span>

                </>

            ) : (

                <>

                    <ShieldCheck className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-emerald-600" />

                    <span>⚡ AI Face Vectors</span>

                </>

            )}

        </button>

    );

};




export { LiveDbSwitch, SyncDbButton, GenerateEmbeddingsButton };
