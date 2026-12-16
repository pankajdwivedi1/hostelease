/**
 * Official 1-Page A4 Hostel Admission & Disciplinary Undertaking PDF Generator
 * Exclusively for Hosteleaze Smart Campus Automation System
 * 
 * Features:
 * - Guaranteed single-page A4 portrait fit filling down to bottom margin
 * - Proportional line spacing & clause separation for maximum legibility
 * - Tenant college logo with automatic fallback to Hosteleaze "UVW" logo (/uvw_logo.jpg)
 * - Complete Undertaking text (Clauses 1 to 16, Preamble, Declarations)
 * - Complete Hostel Authority details (Dean Hostel & Respective Assigned Warden)
 * - Both sides text justification (flush right margin)
 * - Clean deduplication of hostel title for warden
 * - Crisp vector typography, native print & Save-as-PDF dialog
 * - Rock-solid mobile & Android app (Capacitor) support with foolproof Close handler & hardware back button support
 */

import { formatDateDDMMYYYY } from "./dateFormat";

export interface UndertakingPDFData {
  studentProfile: any;
  wardenContactInfo?: { name: string; phone: string; designation?: string };
  deanContactInfo?: { name: string; phone: string; email?: string; designation?: string };
  hosteleazeId?: string;
  tenantLogo?: string;
  tenantName?: string;
  customUndertakingText?: string;
  customWindow?: Window | null;
}

interface ResolvedUndertakingInfo {
  resolvedName: string;
  parentRelation: string;
  resolvedParent: string;
  resolvedCollege: string;
  resolvedInstitutionTitle: string;
  resolvedBranch: string;
  resolvedHostel: string;
  resolvedRoom: string;
  resolvedEmail: string;
  resolvedPhone: string;
  resolvedDate: string;
  resolvedPlace: string;
  displayId: string;
  cleanReg: string;
  deanName: string;
  deanDesig: string;
  deanPhone: string;
  deanEmail: string;
  wardenName: string;
  wardenDisplayDesig: string;
  wardenPhone: string;
  resolvedLogo: string;
  uvwFallbackLogo: string;
  docFilename: string;
  customClauses: string[] | null;
}

function resolveUndertakingData(data: UndertakingPDFData): ResolvedUndertakingInfo {
  const p = (data.studentProfile as any) || {};

  // Resolve Gender & Parent Relationship
  const rawGender = String(p.gender || p.sex || p.dynamicFields?.gender || p.dynamicFields?.sex || "").trim().toLowerCase();
  const isMale = rawGender.startsWith('m') || rawGender === 'male' || rawGender.includes('boy') || rawGender.includes('man');
  const isFemale = !isMale && (rawGender.startsWith('f') || rawGender === 'female' || rawGender.includes('girl') || rawGender.includes('woman'));
  
  let parentRelation = "S/o";
  if (isFemale) {
    parentRelation = "D/o";
  } else if (isMale) {
    parentRelation = "S/o";
  } else {
    const h = String(p.hostelName || p.hostel || "").toLowerCase();
    if (h.includes('gangotri') || h.includes('gaytri') || h.includes('gayatri') || h.includes('girls')) {
      parentRelation = "D/o";
    } else {
      parentRelation = "S/o";
    }
  }

  const resolvedName = p.name || p.fullName || "Student";
  const resolvedParent = p.fatherName || p.motherName || "Parent / Guardian";

  const cachedTenantName =
    typeof window !== "undefined"
      ? (localStorage.getItem("lastTenantName") || localStorage.getItem("tenantName") || "").trim()
      : "";
  const rawTenantName = (data.tenantName || p.tenant?.name || cachedTenantName || "").trim();
  const validTenantName = rawTenantName && rawTenantName.toLowerCase() !== "hosteleaze" ? rawTenantName : "";

  const resolvedCollege = p.collegeName || validTenantName || "Campus Hostel";
  const resolvedInstitutionTitle = (validTenantName || resolvedCollege || "HOSTEL ADMINISTRATION").trim();
  const resolvedBranch = p.branch || "";
  const resolvedHostel = p.hostelName || p.hostel || "Hostel";
  const resolvedRoom = p.room || p.roomNumber || p.roomNo || "N/A";
  
  let resolvedEmail = p.email || "";
  if (!resolvedEmail && p.dynamicFields) {
    for (const [, v] of Object.entries(p.dynamicFields)) {
      if (typeof v === 'string' && v.includes('@') && v.includes('.')) {
        resolvedEmail = v;
        break;
      }
    }
  }
  const resolvedPhone = p.phoneNumber || p.phone || p.studentPhone || "N/A";
  const resolvedDate = p.joiningDate ? formatDateDDMMYYYY(p.joiningDate) : formatDateDDMMYYYY(new Date());
  const resolvedPlace = p.permanentAddress || p.homeState || "Campus";

  // ID Resolution (strip any legacy "Hosteleaze" / "Hostelaze" prefix)
  const stripLegacyIdPrefix = (val: string) =>
    val
      .replace(/hostel[ea]*z?e[\s-_]*(?:id)?[\s-_:]*/gi, "")
      .replace(/^id[\s-_:]*/i, "")
      .trim();

  const rawReg = (p.registrationId || "").trim();
  const isGuest = !rawReg || rawReg.toUpperCase().includes("GUEST") || rawReg.toUpperCase() === "SEC";
  const cleanRegFromProfile = !isGuest ? stripLegacyIdPrefix(rawReg) : "";
  const cleanRegFromProp = stripLegacyIdPrefix(data.hosteleazeId || "");
  const cleanReg = cleanRegFromProfile || cleanRegFromProp || "PENDING";
  const displayId = `ID-${cleanReg}`;

  // Authority Contacts (no hardcoded campus contacts)
  const deanName = data.deanContactInfo?.name || "Dean Hostel";
  const deanDesig = data.deanContactInfo?.designation || "Dean Hostel";
  const deanPhone = data.deanContactInfo?.phone || "";
  const deanEmail = data.deanContactInfo?.email || "";

  const wardenName = data.wardenContactInfo?.name || "Hostel Warden";
  const rawWardenDesig = data.wardenContactInfo?.designation || "Hostel Warden";
  const wardenPhone = data.wardenContactInfo?.phone || "";

  // Clean deduplication for warden designation (avoids "GHB HOSTEL (GHB HOSTEL)")
  let wardenDisplayDesig = rawWardenDesig;
  if (resolvedHostel && !wardenDisplayDesig.toUpperCase().includes(resolvedHostel.toUpperCase())) {
    wardenDisplayDesig += ` (${resolvedHostel})`;
  }

  // Tenant Logo resolution with UVW default fallback
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const uvwFallbackLogo = `${origin}/uvw_logo.jpg`;
  const tenantLogoCandidate = (
    data.tenantLogo ||
    p.tenantLogo ||
    p.collegeLogo ||
    p.tenant?.logo ||
    p.tenant?.logoUrl ||
    (typeof window !== "undefined" ? (localStorage.getItem("lastTenantLogo") || localStorage.getItem("tenantLogo")) : null) ||
    ""
  ).trim();

  let resolvedLogo = uvwFallbackLogo;
  if (tenantLogoCandidate) {
    if (
      tenantLogoCandidate.startsWith("data:") ||
      tenantLogoCandidate.startsWith("http://") ||
      tenantLogoCandidate.startsWith("https://") ||
      tenantLogoCandidate.startsWith("//")
    ) {
      resolvedLogo = tenantLogoCandidate;
    } else if (tenantLogoCandidate.startsWith("/")) {
      resolvedLogo = `${origin}${tenantLogoCandidate}`;
    } else {
      resolvedLogo = `${origin}/${tenantLogoCandidate}`;
    }
  }

  const docFilename = `Undertaking_${resolvedName.replace(/[^a-zA-Z0-9]/g, "_")}_${cleanReg}.pdf`;

  let customClauses: string[] | null = null;
  if (data.customUndertakingText && data.customUndertakingText.trim()) {
    const replaced = data.customUndertakingText
      .replace(/{name}/g, resolvedName)
      .replace(/{parent}/g, resolvedParent)
      .replace(/{college}/g, resolvedCollege)
      .replace(/{email}/g, resolvedEmail || "N/A")
      .replace(/{phone}/g, resolvedPhone)
      .replace(/{date}/g, resolvedDate)
      .replace(/{place}/g, resolvedPlace)
      .replace(/{address}/g, resolvedPlace)
      .replace(/S\/o\s*[\/\\]\s*D\/o/gi, parentRelation)
      .replace(/S\/o\s+or\s+D\/o/gi, parentRelation);
    const extracted = replaced
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => /^\d+\.\s+/.test(line))
      .map((line) => line.replace(/^\d+\.\s+/, "").trim());
    if (extracted.length > 0) {
      customClauses = extracted;
    }
  }

  return {
    resolvedName,
    parentRelation,
    resolvedParent,
    resolvedCollege,
    resolvedInstitutionTitle,
    resolvedBranch,
    resolvedHostel,
    resolvedRoom,
    resolvedEmail,
    resolvedPhone,
    resolvedDate,
    resolvedPlace,
    displayId,
    cleanReg,
    deanName,
    deanDesig,
    deanPhone,
    deanEmail,
    wardenName,
    wardenDisplayDesig,
    wardenPhone,
    resolvedLogo,
    uvwFallbackLogo,
    docFilename,
    customClauses
  };
}

function getUndertakingCssStyles(isScopedOverlay = false): string {
  const scopePrefix = isScopedOverlay ? "#hosteleaze-undertaking-modal-overlay " : "";
  const rootSelector = isScopedOverlay ? "#hosteleaze-undertaking-modal-overlay" : "html, body";

  return `
    @page {
      size: A4 portrait;
      margin: 7mm 10mm 7mm 10mm;
    }
    ${isScopedOverlay ? `
    #hosteleaze-undertaking-modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100vw;
      height: 100vh;
      z-index: 999999;
      background: #f1f5f9;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      margin: 0;
      padding: 0 10px 40px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 8.2pt;
      line-height: 1.38;
      color: #0f172a;
      -webkit-font-smoothing: antialiased;
      box-sizing: border-box;
    }
    ` : `
    html, body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #0f172a;
      background: #f1f5f9;
      font-size: 8.2pt;
      line-height: 1.38;
      -webkit-font-smoothing: antialiased;
    }
    `}
    ${scopePrefix}* {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    @media print {
      ${isScopedOverlay ? `
      body > *:not(#hosteleaze-undertaking-modal-overlay) {
        display: none !important;
      }
      #hosteleaze-undertaking-modal-overlay {
        position: static !important;
        width: 100% !important;
        height: auto !important;
        background: #fff !important;
        padding: 0 !important;
        margin: 0 !important;
        overflow: visible !important;
      }
      ` : `
      html, body {
        background: #fff !important;
        padding: 0 !important;
        margin: 0 !important;
        height: 100% !important;
      }
      `}
      ${scopePrefix}.no-print {
        display: none !important;
      }
      ${scopePrefix}.sheet {
        box-shadow: none !important;
        border: none !important;
        padding: 0 !important;
        margin: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
    }
    ${scopePrefix}.sheet {
      max-width: 790px;
      margin: 16px auto;
      background: #fff;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);
      padding: 22px 26px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    ${scopePrefix}.action-bar {
      max-width: 790px;
      margin: 12px auto 0;
      background: #0f172a;
      color: #fff;
      border-radius: 8px;
      padding: 10px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.15);
    }
    ${scopePrefix}.btn-print {
      background: #2563eb;
      color: #fff;
      border: none;
      padding: 9px 20px;
      border-radius: 6px;
      font-weight: 800;
      font-size: 11.5px;
      letter-spacing: 0.3px;
      text-transform: uppercase;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: background 0.15s;
    }
    ${scopePrefix}.btn-print:hover {
      background: #1d4ed8;
    }
    ${scopePrefix}.btn-close {
      background: #334155;
      color: #fff;
      border: none;
      padding: 8px 14px;
      border-radius: 6px;
      font-weight: 700;
      font-size: 11px;
      cursor: pointer;
      transition: background 0.15s;
    }
    ${scopePrefix}.btn-close:hover {
      background: #475569;
    }
    ${scopePrefix}.header-box {
      border-bottom: 2px solid #0f172a;
      padding-bottom: 9px;
      margin-bottom: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
    }
    ${scopePrefix}.header-left {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
      flex: 1;
    }
    ${scopePrefix}.header-logo {
      width: 50px;
      height: 50px;
      object-fit: contain;
      border-radius: 8px;
      background: #fff;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
      flex-shrink: 0;
    }
    ${scopePrefix}.inst-title {
      font-size: 12.5pt;
      font-weight: 900;
      color: #0f172a;
      letter-spacing: 0.3px;
      text-transform: uppercase;
      line-height: 1.18;
      word-break: break-word;
    }
    ${scopePrefix}.undertaking-title {
      font-size: 10.5pt;
      font-weight: 800;
      color: #1e40af;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      margin-top: 3px;
    }
    ${scopePrefix}.inst-sub {
      font-size: 8pt;
      font-weight: 600;
      color: #64748b;
      margin-top: 2px;
    }
    ${scopePrefix}.inst-sub a {
      color: inherit;
      text-decoration: none;
      cursor: pointer;
    }
    ${scopePrefix}.inst-sub a:hover {
      color: #2563eb;
      text-decoration: underline;
    }
    ${scopePrefix}.badge-verified {
      background: #ecfdf5;
      border: 1px solid #10b981;
      color: #065f46;
      font-size: 8pt;
      font-weight: 900;
      padding: 3px 9px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      display: inline-block;
    }
    ${scopePrefix}.badge-id {
      font-size: 9.5pt;
      font-weight: 900;
      color: #92400e;
      margin-top: 4px;
      letter-spacing: 0.5px;
    }
    ${scopePrefix}.info-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10px;
      font-size: 8.4pt;
      border: 1px solid #cbd5e1;
    }
    ${scopePrefix}.info-table td {
      padding: 5px 8px;
      border: 1px solid #e2e8f0;
      vertical-align: middle;
      line-height: 1.35;
    }
    ${scopePrefix}.info-label {
      font-weight: 700;
      color: #475569;
      background: #f8fafc;
      width: 15%;
    }
    ${scopePrefix}.info-val {
      font-weight: 800;
      color: #0f172a;
      width: 35%;
    }
    ${scopePrefix}.preamble {
      font-size: 8.8pt;
      font-weight: 600;
      line-height: 1.45;
      text-align: justify;
      text-justify: inter-word;
      color: #1e293b;
      margin: 0 0 10px 0;
      background: #f8fafc;
      border-left: 3px solid #2563eb;
      padding: 6px 10px;
      border-radius: 0 4px 4px 0;
    }
    ${scopePrefix}.rules-list {
      margin: 0 0 10px 0;
      padding-left: 18px;
      font-size: 8.2pt;
      line-height: 1.42;
      color: #334155;
    }
    ${scopePrefix}.rules-list li {
      margin-bottom: 5.5px;
      text-align: justify;
      text-justify: inter-word;
    }
    ${scopePrefix}.decl-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 8px 12px;
      margin-bottom: 10px;
    }
    ${scopePrefix}.decl-text {
      margin: 0 0 7px 0;
      font-size: 8.2pt;
      line-height: 1.4;
      font-style: italic;
      color: #1e293b;
      text-align: justify;
      text-justify: inter-word;
    }
    ${scopePrefix}.sig-row {
      display: flex;
      justify-content: space-between;
      gap: 14px;
    }
    ${scopePrefix}.sig-col {
      flex: 1;
      border: 1px dashed #cbd5e1;
      border-radius: 4px;
      padding: 6px 10px;
      background: #fff;
    }
    ${scopePrefix}.sig-label {
      font-size: 7.2pt;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    ${scopePrefix}.sig-name {
      font-size: 10.5pt;
      font-weight: 900;
      color: #1e3a8a;
      font-family: 'Courier New', monospace;
      margin: 3px 0;
    }
    ${scopePrefix}.sig-sub {
      font-size: 7.2pt;
      color: #475569;
    }
    ${scopePrefix}.contacts-box {
      border: 1.5px solid #2563eb;
      border-radius: 6px;
      padding: 8px 12px;
      background: #eff6ff;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      margin-bottom: 8px;
    }
    ${scopePrefix}.contact-col {
      flex: 1;
    }
    ${scopePrefix}.contact-head {
      font-size: 7.5pt;
      font-weight: 800;
      color: #1e40af;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    ${scopePrefix}.contact-title {
      font-size: 8.8pt;
      font-weight: 800;
      color: #0f172a;
      margin: 2px 0;
    }
    ${scopePrefix}.contact-detail {
      font-size: 8pt;
      color: #1e40af;
    }
    ${scopePrefix}.footer-bar {
      border-top: 1px solid #cbd5e1;
      padding-top: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 7.5pt;
      color: #64748b;
    }
  `;
}

function getUndertakingBodyHtml(info: ResolvedUndertakingInfo): string {
  const defaultClausesHtml = `
      <li>I shall maintain discipline, decorum, and good conduct at all times within the hostel premises and shall not indulge in any act of indiscipline or misconduct.</li>
      <li>I shall not leave the hostel premises without obtaining prior permission from the competent authority, wherever applicable.</li>
      <li>I shall not keep or use any prohibited electrical or electronic appliances in the hostel. Any violation of this provision shall render me liable to disciplinary action as recommended by the Discipline Committee.</li>
      <li>I shall neither possess, consume, nor distribute any intoxicating substances, alcoholic beverages, tobacco, cigarettes, vaping devices, or any other smoking materials within the hostel premises. Violation of this condition may result in disciplinary action, including expulsion from the hostel.</li>
      <li>I shall neither engage in nor encourage ragging or any other form of harassment, bullying, or in disciplinary activity. I further undertake to immediately report any such incident to the hostel administration or the appropriate institutional authority.</li>
      <li>I shall strictly comply with all the rules, regulations, instructions, and guidelines issued by the hostel administration and the mess management from time to time.</li>
      <li>I shall not permit any unauthorized person or non-hosteller to stay in or occupy my hostel room without prior written permission from the hostel administration.</li>
      <li>I acknowledge that I am solely responsible for the safety and security of my personal belongings, cash, valuables, and other possessions. The institution and hostel administration shall not be held liable for any loss, theft, or damage to the same.</li>
      <li>I undertake to promptly inform the institution of any change in my residential address, contact details, or the contact details of my parent(s)/guardian(s).</li>
      <li>A student securing less than 75% attendance in any two semesters shall not be eligible for hostel admission or renewal of hostel accommodation for the subsequent academic session.</li>
      <li>The hostel allotment shall remain valid only up to 30 June of the respective academic session unless otherwise notified by the institution.</li>
      <li>In the event of vacating the hostel before the completion of the academic session, I shall be liable to pay the full hostel fee for the entire academic year and mess charges up to the month in which I vacate the hostel. The hostel fee shall be non-refundable under any circumstances.</li>
      <li>The hostel administration reserves the absolute right to change, shift, or reassign my hostel room at any time in the interest of administration, discipline, maintenance, or any other institutional requirement.</li>
      <li>I understand and agree that the hostel fee is subject to revision from the subsequent academic session as determined by the competent authority of the institution.</li>
      <li>I further undertake to comply with any additional rules, regulations, or instructions issued by the institution or hostel administration from time to time. Failure to comply with any of the above conditions may result in disciplinary action, including suspension or cancellation of hostel accommodation, without prejudice to any other action deemed appropriate by the institution.</li>
      <li>I will not remain in hostel room during the class hours, without any valid reason. In case there is a reason, the warden will be informed by me. In case I fail to do so, action may be taken against me.</li>`;

  const clausesHtml = info.customClauses && info.customClauses.length > 0
    ? info.customClauses
        .map((c) => `<li>${c.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</li>`)
        .join("\n      ")
    : defaultClausesHtml;

  return `
  <div class="action-bar no-print">
    <div>
      <strong style="font-size: 13px;">${info.resolvedInstitutionTitle} • Official Hostel Admission Undertaking</strong>
      <div style="font-size: 10.5px; color: #94a3b8;">Formatted for 1-Page A4 PDF • Crisp Vector Text (Print or Save As PDF)</div>
    </div>
    <div style="display: flex; gap: 8px;">
      <button class="btn-print" onclick="window.triggerUndertakingPrint ? window.triggerUndertakingPrint() : window.print()">🖨️ Print / Save as PDF</button>
      <button class="btn-close" onclick="window.closeUndertakingWindow ? window.closeUndertakingWindow() : window.close()">✕ Close</button>
    </div>
  </div>

  <div class="sheet">
    <!-- Header -->
    <div class="header-box">
      <div class="header-left">
        <img class="header-logo" src="${info.resolvedLogo}" alt="University / Institution Logo" onerror="if (this.src !== '${info.uvwFallbackLogo}') { this.src = '${info.uvwFallbackLogo}'; }" />
        <div>
          <div class="inst-title">${info.resolvedInstitutionTitle}</div>
          <div class="undertaking-title">HOSTEL ADMISSION & DISCIPLINARY UNDERTAKING</div>
          <div class="inst-sub"><a href="https://www.hosteleaze.com" target="_blank" rel="noopener noreferrer">Smart Campus Automation System</a></div>
        </div>
      </div>
      <div style="text-align: right; flex-shrink: 0;">
        <div class="badge-verified">✓ Digitally Accepted</div>
        <div class="badge-id">${info.displayId}</div>
      </div>
    </div>

    <!-- Student & Hostel Reference Grid -->
    <table class="info-table">
      <tbody>
        <tr>
          <td class="info-label">Student Name:</td>
          <td class="info-val">${info.resolvedName}</td>
          <td class="info-label">${info.parentRelation} Parent:</td>
          <td class="info-val">${info.resolvedParent}</td>
        </tr>
        <tr>
          <td class="info-label">Hostel & Room:</td>
          <td class="info-val">${info.resolvedHostel} (Room #${info.resolvedRoom})</td>
          <td class="info-label">College / Branch:</td>
          <td class="info-val">${info.resolvedCollege} ${info.resolvedBranch ? '• ' + info.resolvedBranch : ''}</td>
        </tr>
        <tr>
          <td class="info-label">Contact:</td>
          <td class="info-val">Mob: <strong>${info.resolvedPhone}</strong> • ${info.resolvedEmail}</td>
          <td class="info-label">Date & Place:</td>
          <td class="info-val"><strong>${info.resolvedDate}</strong> • Place: ${info.resolvedPlace}</td>
        </tr>
      </tbody>
    </table>

    <!-- Preamble -->
    <div class="preamble">
      I, <strong>${info.resolvedName}</strong>, ${info.parentRelation} <strong>${info.resolvedParent}</strong>, student of <strong>${info.resolvedCollege}</strong> (Email: ${info.resolvedEmail}, Mobile: ${info.resolvedPhone}), hereby undertake that I shall abide by the following terms and conditions governing my stay in the hostel:
    </div>

    <!-- Clauses (Numbered, Spacious & Justified) -->
    <ol class="rules-list">
      ${clausesHtml}
    </ol>

    <!-- Declaration & Signatures -->
    <div class="decl-box">
      <div class="decl-text">
        I hereby declare that I have carefully read, understood, and accepted all the above terms and conditions. I agree to abide by them throughout my stay in the hostel.
      </div>
      <div class="sig-row">
        <div class="sig-col">
          <div class="sig-label">Student Digital Signature</div>
          <div class="sig-name">✓ ${info.resolvedName}</div>
          <div class="sig-sub">Date: <strong>${info.resolvedDate}</strong> • Place: ${info.resolvedPlace}</div>
        </div>
        <div class="sig-col">
          <div class="sig-label">Parent / Guardian Certification</div>
          <div class="sig-name">✓ ${info.resolvedParent}</div>
          <div class="sig-sub">Certified: Ward will abide by hostel terms • Date: <strong>${info.resolvedDate}</strong></div>
        </div>
      </div>
    </div>

    <!-- Official Contacts (Dean & Respective Assigned Hostel Warden) -->
    <div class="contacts-box">
      <div class="contact-col">
        <div class="contact-head">Hostel Administration & Grievances</div>
        <div class="contact-title">${info.deanName} (${info.deanDesig})</div>
        <div class="contact-detail">${[info.deanPhone ? `Mob: <strong>${info.deanPhone}</strong>` : "", info.deanEmail ? `Email: ${info.deanEmail}` : ""].filter(Boolean).join(" • ") || "Contact Campus Administration"}</div>
      </div>
      <div class="contact-col" style="border-left: 1px solid #bfdbfe; padding-left: 14px;">
        <div class="contact-head">Respective Hostel Warden</div>
        <div class="contact-title">${info.wardenName} - ${info.wardenDisplayDesig}</div>
        <div class="contact-detail">${info.wardenPhone ? `Mob: <strong>${info.wardenPhone}</strong>` : "Contact Hostel Office"}</div>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer-bar">
      <div>Certified Computer-Generated Record • <strong>${info.resolvedInstitutionTitle}</strong></div>
      <div>Document ID: <strong>${info.displayId}</strong> • Legally Binding Onboarding Archive</div>
    </div>
  </div>
  `;
}

/**
 * Builds standalone HTML document for new tabs or iframes
 */
export function buildUndertakingHtml(data: UndertakingPDFData): { html: string; filename: string } {
  const info = resolveUndertakingData(data);
  const css = getUndertakingCssStyles(false);
  const bodyHtml = getUndertakingBodyHtml(info);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${info.docFilename}</title>
  <style>
    ${css}
  </style>
</head>
<body>
  ${bodyHtml}

  <script>
    function closeUndertakingWindow() {
      // 1. Post message to parent if opened in iframe/web context
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: 'HOSTEL_EAZE_CLOSE_UNDERTAKING' }, '*');
        }
      } catch (e) {}

      // 2. Try window.close() (works in tabs opened via script)
      try {
        window.close();
      } catch (e) {}

      // 3. Fallback for Android WebView / mobile when window.close() is blocked
      setTimeout(function() {
        if (!window.closed) {
          if (window.history && window.history.length > 1) {
            window.history.back();
          } else {
            window.location.href = '/student';
          }
        }
      }, 120);
    }
    window.closeUndertakingWindow = closeUndertakingWindow;

    function triggerUndertakingPrint() {
      try {
        window.print();
      } catch (e) {
        console.error(e);
      }
    }
    window.triggerUndertakingPrint = triggerUndertakingPrint;

    // Auto-trigger print on standalone new tabs after rendering
    setTimeout(() => {
      try {
        window.focus();
        window.print();
      } catch (e) {
        console.error(e);
      }
    }, 450);
  </script>
</body>
</html>`;

  return { html, filename: info.docFilename };
}

/**
 * Renders an in-app full-screen preview overlay directly in the DOM.
 * This completely avoids document.write wiping out the React app on Android APK / Capacitor WebViews,
 * guarantees that clicking "Close" immediately dismisses the view without reload,
 * and seamlessly intercepts the Android hardware / swipe Back button.
 */
function renderInAppUndertakingOverlay(info: ResolvedUndertakingInfo): void {
  if (typeof document === "undefined") return;

  // Clean up any existing overlay
  const existingOverlay = document.getElementById("hosteleaze-undertaking-modal-overlay");
  if (existingOverlay) existingOverlay.remove();
  const existingStyle = document.getElementById("hosteleaze-undertaking-modal-styles");
  if (existingStyle) existingStyle.remove();

  // Create style element for scoped styles & print media rules
  const styleEl = document.createElement("style");
  styleEl.id = "hosteleaze-undertaking-modal-styles";
  styleEl.innerHTML = getUndertakingCssStyles(true);
  document.head.appendChild(styleEl);

  // Create overlay container
  const overlay = document.createElement("div");
  overlay.id = "hosteleaze-undertaking-modal-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.innerHTML = getUndertakingBodyHtml(info);

  // Cleanup helper
  let isClosed = false;
  const closeOverlay = () => {
    if (isClosed) return;
    isClosed = true;

    window.removeEventListener("popstate", handlePopState);
    window.removeEventListener("message", handleMessage);

    if (overlay.parentNode) {
      overlay.parentNode.removeChild(overlay);
    }
    if (styleEl.parentNode) {
      styleEl.parentNode.removeChild(styleEl);
    }

    document.body.style.overflow = "";

    // Clear history entry if was pushed
    try {
      if (window.history.state?.hosteleazeUndertakingModal) {
        window.history.back();
      }
    } catch (e) {}
  };

  const handlePopState = () => {
    closeOverlay();
  };

  const handleMessage = (event: MessageEvent) => {
    if (
      event.data &&
      (event.data.type === "HOSTEL_EAZE_CLOSE_UNDERTAKING" || event.data === "HOSTEL_EAZE_CLOSE_UNDERTAKING")
    ) {
      closeOverlay();
    }
  };

  // Push history state so Android hardware back button cleanly closes this overlay instead of exiting the app
  try {
    window.history.pushState({ hosteleazeUndertakingModal: true }, "");
    window.addEventListener("popstate", handlePopState, { once: true });
  } catch (e) {}

  window.addEventListener("message", handleMessage);

  // Attach direct DOM event handlers
  const closeBtn = overlay.querySelector(".btn-close");
  if (closeBtn) {
    (closeBtn as HTMLElement).onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeOverlay();
    };
  }

  const printBtn = overlay.querySelector(".btn-print");
  if (printBtn) {
    (printBtn as HTMLElement).onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        window.print();
      } catch (err) {
        console.error("Print error:", err);
      }
    };
  }

  // Prevent background scrolling while overlay is open
  document.body.style.overflow = "hidden";
  document.body.appendChild(overlay);
}

/**
 * Main Undertaking PDF Generator entry point
 */
export function generateUndertakingPDF(data: UndertakingPDFData): void {
  if (typeof window === "undefined") return;

  const info = resolveUndertakingData(data);

  // Detect native Android / Capacitor / mobile WebView environment
  const isNativeApp = Boolean(
    (window as any).Capacitor?.isNativePlatform?.() ||
    (window as any).Capacitor?.getPlatform?.() === "android" ||
    (window as any).Capacitor?.getPlatform?.() === "ios" ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
  );

  // 1. If caller provided an explicit customWindow, write to it
  if (data.customWindow !== undefined && data.customWindow !== null) {
    const { html } = buildUndertakingHtml(data);
    data.customWindow.document.write(html);
    data.customWindow.document.close();
    return;
  }

  // 2. On Native Mobile (Capacitor APK) & mobile devices:
  // Render the in-app full-screen overlay directly.
  // This prevents window.open returning the current window and destroying the React DOM with document.write.
  if (isNativeApp) {
    renderInAppUndertakingOverlay(info);
    return;
  }

  // 3. On Desktop Web / PWA:
  // Attempt to open in a new standalone tab
  let printWindow: Window | null = null;
  try {
    printWindow = window.open("", "_blank");
  } catch (e) {
    printWindow = null;
  }

  // If window.open was blocked by popup blocker OR returned current window
  if (!printWindow || printWindow === window) {
    // Seamlessly fall back to the in-app overlay instead of blocking or destroying the app
    renderInAppUndertakingOverlay(info);
    return;
  }

  // Otherwise, write into the newly spawned tab
  const { html } = buildUndertakingHtml(data);
  printWindow.document.write(html);
  printWindow.document.close();
}
