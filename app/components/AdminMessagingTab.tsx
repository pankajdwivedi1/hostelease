"use client";

import React from "react";

interface AdminMessagingTabProps {
  currentTab: string;
  isWarden: boolean;
  wardenHostelName: string | null;
  authorizedHostels: any[];
  hostels: any[];
  students: any[];
  adminNotifications: any[];
  newMessage: any;
  setNewMessage: React.Dispatch<React.SetStateAction<any>>;
  sendingMessage: boolean;
  editingNotificationId: string | null;
  setEditingNotificationId: React.Dispatch<React.SetStateAction<string | null>>;
  handleCleanup: (type: "attendance" | "notifications") => Promise<void> | void;
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleSendMessage: () => Promise<void> | void;
  handleDeleteNotification: (id: string) => Promise<void> | void;
  formatDateDDMMYYYY: (d: any) => string;
}

export default function AdminMessagingTab({
  currentTab,
  isWarden,
  wardenHostelName,
  authorizedHostels,
  hostels,
  students,
  adminNotifications,
  newMessage,
  setNewMessage,
  sendingMessage,
  editingNotificationId,
  setEditingNotificationId,
  handleCleanup,
  handleImageUpload,
  handleSendMessage,
  handleDeleteNotification,
  formatDateDDMMYYYY,
}: AdminMessagingTabProps) {
  return (
              <div className={currentTab === 'messaging' ? 'block space-y-6' : 'hidden'}>

                  <div className="flex items-center justify-between">

                    <div>

                      <h2 className="text-xs sm:text-sm md:text-sm font-bold text-foreground tracking-tight leading-snug">{isWarden ? "Warden Messaging System" : "Dean Messaging System"}</h2>

                      <p className="hidden sm:block text-sm text-secondary">Broadcast messages to students or individuals</p>

                    </div>

                    <button

                      onClick={() => handleCleanup("notifications")}

                      className="px-2.5 py-1.5 sm:px-4 sm:py-2 text-[10px] sm:text-xs font-semibold text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors whitespace-nowrap shrink-0"

                    >

                      Clear History (30+ Days)

                    </button>

                  </div>



                  <div className="bg-filler p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-blue-100 shadow-sm">

                    <div className="space-y-4">

                      <div>

                        <div className="flex items-center justify-between mb-2">

                          <label className="block text-[10px] sm:text-xs font-bold text-secondary uppercase">Message Content</label>

                          <label className="cursor-pointer bg-blue-50 text-blue-600 px-2 sm:px-3 py-0.5 sm:py-1 rounded-md sm:rounded-lg text-[9px] sm:text-[10px] font-bold hover:bg-blue-100 transition-colors flex items-center gap-1">

                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>

                            {newMessage.image ? "Change Image" : "Add Image (Paste/Upload)"}

                            <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />

                          </label>

                        </div>

                        <div className="relative">

                          <textarea

                            value={newMessage.message}

                            onChange={(e) => setNewMessage({ ...newMessage, message: e.target.value })}

                            onPaste={(e) => {

                              const item = e.clipboardData.items[0];

                              if (item?.type.startsWith('image/')) {

                                const file = item.getAsFile();

                                if (file) {

                                  const reader = new FileReader();

                                  reader.onloadend = () => {

                                    setNewMessage(prev => ({ ...prev, image: reader.result as string }));

                                  };

                                  reader.readAsDataURL(file);

                                }

                              }

                            }}

                            placeholder="Type your message here... You can also paste an image directly."

                            className="w-full p-2.5 sm:p-4 rounded-lg sm:rounded-xl border border-gray-200 focus:outline-none focus:border-blue-500 min-h-[90px] sm:min-h-[120px] text-xs sm:text-sm placeholder:text-[11px] sm:placeholder:text-sm"

                          />

                          {newMessage.image && (

                            <div className="mt-3 relative inline-block">

                              <img src={newMessage.image} alt="Preview" className="max-h-40 rounded-lg border border-gray-100 shadow-sm" />

                              <button

                                onClick={() => setNewMessage(prev => ({ ...prev, image: "" }))}

                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg hover:bg-red-600 transition-colors"

                              >

                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>

                              </button>

                            </div>

                          )}

                        </div>

                      </div>



                      <div className="grid grid-cols-4 sm:grid-cols-3 gap-1.5 sm:gap-2">

                        <div>

                          <label className="block text-[8px] md:text-xs font-bold text-secondary uppercase mb-1.5 md:mb-2">Target</label>

                          <select

                            value={newMessage.targetType}

                            onChange={(e: any) => {

                              const targetType = e.target.value;

                              setNewMessage({

                                ...newMessage,

                                targetType,

                                targetHostel: (isWarden && wardenHostelName && (targetType === "hostel" || targetType === "all"))

                                  ? wardenHostelName

                                  : newMessage.targetHostel

                              });

                            }}

                            disabled={isWarden && authorizedHostels.length === 1}

                            className={`w-full h-9 md:h-11 px-2 md:px-4 rounded-lg md:rounded-xl border border-gray-200 text-[10px] md:text-sm focus:outline-none focus:border-blue-500 ${(isWarden && authorizedHostels.length === 1) ? 'opacity-70 cursor-not-allowed bg-gray-50' : ''}`}

                          >

                            {isWarden ? (

                              <>

                                <option value="hostel">

                                  {authorizedHostels.length > 1 ? "Auth Hostels" : (wardenHostelName || "Hostel")}

                                </option>

                                {authorizedHostels.length > 1 && (

                                  <option value="specific_hostel">Specific</option>

                                )}

                              </>

                            ) : (

                              <>

                                <option value="all">All</option>

                                <option value="hostel">Hostel</option>

                                <option value="individual">ID</option>

                              </>

                            )}

                          </select>

                        </div>



                        <div>

                          <label className="block text-[8px] md:text-xs font-bold text-secondary uppercase mb-1.5 md:mb-2">Priority</label>

                          <select

                            value={newMessage.priority}

                            onChange={(e: any) => setNewMessage({ ...newMessage, priority: e.target.value })}

                            className="w-full h-9 md:h-11 px-2 md:px-4 rounded-lg md:rounded-xl border border-gray-200 text-[10px] md:text-sm focus:outline-none focus:border-blue-500"

                          >

                            <option value="normal">Normal</option>

                            <option value="urgent">Urgent</option>

                            <option value="critical">Critical</option>

                          </select>

                        </div>



                        <div>

                          <label className="block text-[8px] md:text-xs font-bold text-secondary uppercase mb-1.5 md:mb-2">Duration</label>

                          <select

                            value={newMessage.expiryHours}

                            onChange={(e) => setNewMessage({ ...newMessage, expiryHours: e.target.value })}

                            className="w-full h-9 md:h-11 px-2 md:px-4 rounded-lg md:rounded-xl border border-gray-200 text-[10px] md:text-sm focus:outline-none focus:border-blue-500"

                          >

                            <option value="1">1H</option>

                            <option value="6">6H</option>

                            <option value="12">12H</option>

                            <option value="24">1D</option>

                            <option value="72">3D</option>

                            <option value="168">1W</option>

                            <option value="never">∞ </option>

                          </select>

                        </div>



                        {/* 📱 Mobile View Only: Send Notification Button right beside Duration */}
                        <div className="sm:hidden flex flex-col justify-end">
                          <label className="block text-[8px] font-bold text-transparent uppercase mb-1.5 select-none">&nbsp;</label>
                          <button
                            onClick={handleSendMessage}
                            disabled={sendingMessage || !newMessage.message}
                            className={`w-full h-9 px-0.5 ${editingNotificationId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-blue-600 hover:bg-blue-700'} text-white rounded-lg font-bold text-[8px] leading-tight transition-all shadow-sm flex items-center justify-center text-center disabled:bg-gray-300 disabled:shadow-none`}
                            title={editingNotificationId ? "Update Broadcast" : "Send Notification"}
                          >
                            <span className="line-clamp-2">
                              {sendingMessage ? "Sending..." : editingNotificationId ? "Update" : "Send Notification"}
                            </span>
                          </button>
                        </div>

                      </div>



                      {(newMessage.targetType === "hostel" || newMessage.targetType === "specific_hostel") && (

                        <div>

                          <label className="block text-xs font-bold text-secondary uppercase mb-2">Select Hostel</label>

                          <select

                            value={newMessage.targetHostel}

                            onChange={(e) => setNewMessage({ ...newMessage, targetHostel: e.target.value })}

                            className="w-full h-11 px-4 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-blue-500"

                            disabled={isWarden && newMessage.targetType === "hostel" && authorizedHostels.length === 1}

                          >

                            <option value="">Choose Hostel...</option>

                            {(isWarden ? authorizedHostels : hostels.map(h => h.name)).map((hName) => (

                              <option key={hName} value={hName.toUpperCase()}>

                                {hName.toUpperCase()}

                              </option>

                            ))}

                          </select>

                        </div>

                      )}



                      {newMessage.targetType === "individual" && (

                        <div>

                          <label className="block text-xs font-bold text-secondary uppercase mb-2">Student ID/Email</label>

                          <input

                            type="text"

                            value={newMessage.targetStudentId}

                            onChange={(e) => setNewMessage({ ...newMessage, targetStudentId: e.target.value })}

                            placeholder="Enter Student ID (e.g. BOYS-0001)"

                            className="w-full h-11 px-4 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-blue-500"

                          />

                        </div>

                      )}



                      {/* 💻 Desktop View: Full-width button below */}
                      <button
                        onClick={handleSendMessage}
                        disabled={sendingMessage || !newMessage.message}
                        className={`hidden sm:block w-full py-3.5 text-sm ${editingNotificationId ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-200' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-200'} text-white rounded-xl font-bold transition-all shadow-lg disabled:bg-gray-300 disabled:shadow-none`}
                      >
                        {sendingMessage ? "Processing..." : editingNotificationId ? "Update Broadcast" : "Send Notification"}
                      </button>

                      {editingNotificationId && (

                        <button

                          onClick={() => {

                            setEditingNotificationId(null);

                            setNewMessage({

                              message: "",

                              targetType: "all",

                              targetHostel: "",

                              targetStudentId: "",

                              priority: "normal",

                              image: "",

                              expiryHours: "24"

                            });

                          }}

                          className="w-full py-2 text-xs font-bold text-gray-400 hover:text-gray-600 uppercase tracking-widest mt-2"

                        >

                          Cancel Editing

                        </button>

                      )}

                    </div>

                  </div>



                  <div className="space-y-3">

                    <h3 className="text-xs sm:text-sm font-bold text-secondary uppercase">Recent Broadcasts</h3>

                    {adminNotifications.filter(n => !n.message?.includes("Attendance Time Updated")).length === 0 ? (

                      <p className="text-secondary text-xs sm:text-sm italic">No recent messages sent</p>

                    ) : (

                      adminNotifications.filter(n => !n.message?.includes("Attendance Time Updated")).map((notif, idx) => (

                        <div key={notif._id || notif.id || `admin-notif-${idx}`} className="bg-white p-4 rounded-xl border border-gray-200 flex items-start gap-4">

                          <div

                            className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${notif.priority === "critical"

                              ? "bg-red-500"

                              : notif.priority === "urgent"

                                ? "bg-orange-500"

                                : "bg-blue-500"

                              }`}

                          />

                          <div className="flex-1">

                            <div className="flex justify-between items-start">

                              <div className="flex flex-col">

                                <span className="text-[10px] font-black uppercase text-secondary tracking-widest">{notif.targetType} broadcast</span>

                                {notif.targetType === "individual" && notif.targetStudentId && (

                                  <span className="text-[10px] font-bold text-blue-600 uppercase mt-0.5">

                                    To: {notif.targetStudentId.name} ({notif.targetStudentId.registrationId})

                                  </span>

                                )}

                              </div>

                              <span className="text-[10px] text-secondary">{formatDateDDMMYYYY(notif.createdAt)}</span>

                            </div>

                            <p className="text-sm text-foreground mt-1">{notif.message}</p>

                            {notif.image && (

                              <div className="mt-2">

                                <img src={notif.image} alt="Broadcast" className="max-h-20 rounded-lg border border-gray-100" />

                              </div>

                            )}

                            <div className="flex justify-between items-end mt-2">

                              <div className="text-[10px] font-bold text-blue-600">Acknowledged by: {notif.acknowledgedBy?.length || 0} students</div>

                              <div className="flex gap-4 items-center">

                                {(() => {

                                  const isDeanOrAdminBroadcast = notif.senderRole === "dean" || notif.senderRole === "superadmin" || notif.targetType === "all";

                                  const canDelete = !isWarden || (!isDeanOrAdminBroadcast && (notif.senderRole === "warden" || notif.senderHostel === wardenHostelName || notif.targetHostel === wardenHostelName));

                                  if (isWarden && !canDelete) {

                                    return (

                                      <span className="text-[9px] font-bold text-purple-600 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-100 uppercase tracking-wider">

                                        Dean Broadcast

                                      </span>

                                    );

                                  }

                                  return (

                                    <>

                                       <button

                                        onClick={() => {

                                          setEditingNotificationId(notif._id || notif.id || null);

                                          setNewMessage({

                                            message: notif.message,

                                            targetType: notif.targetType,

                                            targetHostel: notif.targetHostel || "",

                                            targetStudentId: typeof notif.targetStudentId === 'string' ? notif.targetStudentId : (notif.targetStudentId?.registrationId || ""),

                                            priority: notif.priority || "normal",

                                            image: notif.image || "",

                                            expiryHours: "24"

                                          });

                                          window.scrollTo({ top: 0, behavior: 'smooth' });

                                        }}

                                        className="text-[10px] font-black text-amber-600 uppercase hover:underline"

                                      >

                                        Edit

                                      </button>

                                      <button

                                        onClick={() => {

                                          const nId = notif._id || notif.id;

                                          if (nId) handleDeleteNotification(nId);

                                        }}

                                        className="text-[10px] font-black text-red-600 uppercase hover:underline"

                                      >

                                        Delete

                                      </button>

                                    </>

                                  );

                                })()}

                              </div>

                            </div>

                          </div>

                        </div>

                      ))

                    )}

                  </div>

              </div>
  );
}
