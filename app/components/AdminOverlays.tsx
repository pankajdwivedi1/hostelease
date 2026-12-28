"use client";

import React from "react";
import dynamic from "next/dynamic";
import { showConfirm } from "@/lib/toast";

const HostelManagementModal = dynamic(() => import("./HostelManagementModal"), { ssr: false });
const GatepassManagementModal = dynamic(() => import("./GatepassManagementModal"), { ssr: false });
const BankSettingsModal = dynamic(() => import("./BankSettingsModal"), { ssr: false });
const CampusLocationModal = dynamic(() => import("./CampusLocationModal"), { ssr: false });
const BulkMarkConfirmModal = dynamic(() => import("./AttendanceConfirmModals").then((m) => m.BulkMarkConfirmModal), { ssr: false });
const UnmarkConfirmModal = dynamic(() => import("./AttendanceConfirmModals").then((m) => m.UnmarkConfirmModal), { ssr: false });
const FaceVerificationReviewModal = dynamic(() => import("./FaceVerificationReviewModal"), { ssr: false });
const AttendanceTimeModal = dynamic(() => import("./AttendanceTimeModal"), { ssr: false });
const HomeLeaveModal = dynamic(() => import("./HomeLeaveModal").then((m) => m.HomeLeaveModal), { ssr: false });
const EditLeaveModal = dynamic(() => import("./HomeLeaveModal").then((m) => m.EditLeaveModal), { ssr: false });
const ExportOptionsModal = dynamic(() => import("./ExportPreviewModal").then((m) => m.ExportOptionsModal), { ssr: false });
const ExportPreviewModal = dynamic(() => import("./ExportPreviewModal").then((m) => m.ExportPreviewModal), { ssr: false });
const DatabaseExportModal = dynamic(() => import("./DatabaseExportModal"), { ssr: false });
const FormTemplateModal = dynamic(() => import("./FormBuilderModals").then((m) => m.FormTemplateModal), { ssr: false });
const FormVersionHistoryModal = dynamic(() => import("./FormBuilderModals").then((m) => m.FormVersionHistoryModal), { ssr: false });
const FormChangePreviewModal = dynamic(() => import("./FormBuilderModals").then((m) => m.FormChangePreviewModal), { ssr: false });
const StudentPasswordResetModal = dynamic(() => import("./StudentPasswordResetModal"), { ssr: false });
const BulkStudentUpdateModal = dynamic(() => import("./BulkStudentUpdateModal"), { ssr: false });
const EditStudentModal = dynamic(() => import("./EditStudentModal"), { ssr: false });
const StudentDetailsModal = dynamic(() => import("./StudentDetailsModal"), { ssr: false });
const SubscriptionRenewalModal = dynamic(() => import("./SubscriptionRenewalModal"), { ssr: false });
const SystemSettingsModal = dynamic(() => import("./SystemSettingsModal"), { ssr: false });
const ParentConsentVideoModal = dynamic(() => import("./ParentConsentVideoModal"), { ssr: false });
const FaceIdentifierModal = dynamic(() => import("./FaceIdentifierModal"), { ssr: false });

export default function AdminOverlays(props: any) {
  const {
    selectedStudent,
    setSelectedStudent,
    allowDeanEditProfile,
    allowDeanRemoveStudent,
    canWardenEditSelectedStudent,
    canWardenRemoveSelectedStudent,
    title,
    showRemoveButton,
    normalizeFloorName,
    attendanceCalendarMonth,
    setAttendanceCalendarMonth,
    deletingStudentId,
    filter,
    gatePassCalendarMonth,
    setGatePassCalendarMonth,
    gatePassViewMode,
    setGatePassViewMode,
    homeLeaveCalendarMonth,
    setHomeLeaveCalendarMonth,
    homeLeaveViewMode,
    setHomeLeaveViewMode,
    hostelLocations,
    isLoadingStudentHistory,
    isTogglingStatus,
    permissions,
    presentStudentIds,
    savedFormBuilderConfig,
    selectedAttendanceDate,
    setSelectedAttendanceDate,
    selectedGatePassDate,
    setSelectedGatePassDate,
    selectedHomeLeaveDate,
    setSelectedHomeLeaveDate,
    setActiveConsentVideoUrl,
    setEditErrors,
    setEditStudentForm,
    setShowAttendanceModeSelector,
    setShowDeleteConfirm,
    setShowEditStudentModal,
    setShowMonthAttendance,
    setShowMonthHomeLeaves,
    setShowMonthOutings,
    setStudentAttendanceViewMode,
    setStudentHistoryTab,
    setZoomedImage,
    showAttendanceModeSelector,
    showMonthAttendance,
    showMonthHomeLeaves,
    showMonthOutings,
    studentAttendanceViewMode,
    studentAttendances,
    studentGatePasses,
    studentHistoryTab,
    studentHomeLeaves,
    studentPermissionsList,
    handleManualToggle,
    handleResetDeviceID,
    handleToggleProfileLock,
    handleUpdateAttendanceMode,
    openEditLeaveModal,
    formatWardenDisplayName,
    getHostelCategory,
    formatGateDisplayName,
    showDeleteConfirm,
    handleDeleteStudent,
    showMarkBulkConfirm,
    setShowMarkBulkConfirm,
    bulkMarkStudentIds,
    executeMarkBulkAttendance,
    showUnmarkConfirm,
    setShowUnmarkConfirm,
    unmarkTarget,
    setUnmarkTarget,
    executeUnmarkBulkAttendance,
    executeUnmarkAttendance,
    showExportOptionsModal,
    setShowExportOptionsModal,
    selectedExportColumns,
    setSelectedExportColumns,
    EXPORT_COLUMNS,
    exportType,
    handleExportOption,
    showExportPreview,
    exportPreviewData,
    selectedDate,
    selectedEndDate,
    attendanceHostelFilter,
    confirmDownload,
    showLocationModal,
    setShowLocationModal,
    isLocationModalMaximized,
    setIsLocationModalMaximized,
    locationForm,
    setLocationForm,
    mapType,
    setMapType,
    mapZoom,
    setMapZoom,
    isMeasuring,
    setIsMeasuring,
    measurePoints,
    setMeasurePoints,
    measureDistance,
    setMeasureDistance,
    gpsAccuracy,
    isLocationChecking,
    lockProgress,
    editingLocationIndex,
    handleSaveLocation,
    getAccurateLocation,
    fillWithCurrentLocation,
    showMapSwitcher,
    setShowMapSwitcher,
    showEditStudentModal,
    editStudentForm,
    validateAndProcessBiometricPhoto,
    fetchStudents,
    setStudents,
    showToast,
    reviewingLog,
    handleResetPassword,
    showAttendanceTimeModal,
    setShowAttendanceTimeModal,
    attendanceTimeSettings,
    setAttendanceTimeSettings,
    isUpdatingAttendanceTime,
    handleSaveAttendanceTime,
    showPasswordResetModal,
    setShowPasswordResetModal,
    newPassword,
    setNewPassword,
    showPassword,
    setShowPassword,
    isUpdatingPassword,
    handleChangePassword,
    showBulkUpdateModal,
    setShowBulkUpdateModal,
    bulkStudentsEditList,
    setBulkStudentsEditList,
    isBulkUpdating,
    bulkFillColumn,
    setBulkFillColumn,
    bulkFillValue,
    setBulkFillValue,
    handleBulkUpdateStudents,
    exportBulkStudentsToExcel,
    handleBulkStudentsExcelUpload,
    showIdentifierModal,
    setShowIdentifierModal,
    students,
    showSystemSettingsModal,
    setShowSystemSettingsModal,
    activeSettingsTab,
    setActiveSettingsTab,
    deanName,
    setDeanName,
    deanEmail,
    setDeanEmail,
    deanPhone,
    setDeanPhone,
    superAdminPhone,
    setSuperAdminPhone,
    isUpdatingSuperAdmin,
    handleUpdateSuperAdminCredentials,
    tenantFormData,
    setTenantFormData,
    isUpdatingTenant,
    handleUpdateTenantConfig,
    undertakingText,
    setUndertakingText,
    requireUndertaking,
    setRequireUndertaking,
    saveUndertakingSettings,
    wifiWhitelist,
    setWifiWhitelist,
    developerPassword,
    setDeveloperPassword,
    newDeveloperPassword,
    setNewDeveloperPassword,
    showDeveloperPassword,
    setShowDeveloperPassword,
    globalWardenPassword,
    getpassPassword,
    handleManageWardenAccount,
    wardenAccounts,
    formatHostelDisplay,
    isUpdatingSettings,
    handleToggleDeveloperSetting,
    handleUpdateQrCooldown,
    enforceUniqueErpId,
    enforceUniquePhone,
    enforceUniqueEmail,
    enforceUniqueFace,
    aadhaarVerificationMode,
    qrScanCooldownMinutes,
    allowEmergencyExitWithoutCooldown,
    enableGateCameraScan,
    allowWardenAddStudent,
    allowDeanAddStudent,
    allowWardenEditProfile,
    allowWardenRemoveStudent,
    allowBulkStudentUpdates,
    allowBulkPermissionManagement,
    superAdminNotifications,
    deanNotifications,
    parentNotifications,
    studentNotifications,
    enableVideoVoiceCall,
    overlapRadius,
    prioritizeAssignedHostel,
    enableManualAttendance,
    notificationSettings,
    handleToggleNotificationSetting,
    handleAudit,
    isAuditing,
    activeAuditType,
    auditResults,
    handleToggleBiometricRetake,
    isFlaggingBiometricRetake,
    selectedBiometricStudentIds,
    setSelectedBiometricStudentIds,
    biometricAuditSearch,
    setBiometricAuditSearch,
    biometricAuditHostel,
    setBiometricAuditHostel,
    biometricAuditSemester,
    setBiometricAuditSemester,
    biometricAuditDisplayLimit,
    setBiometricAuditDisplayLimit,
    formBuilderFields,
    setFormBuilderFields,
    formBuilderVersions,
    setShowVersionHistoryModal,
    setShowTemplateModal,
    formTemplates,
    selectedTemplateId,
    setSelectedTemplateId,
    handleUpdateFormBuilder,
    handleFormBuilderDragStart,
    handleFormBuilderDragOver,
    handleFormBuilderDrop,
    handlePreviewFormBuilderHub,
    draggedColumnIndex,
    isSavingSystemSettings,
    showBankSettingsModal,
    setShowBankSettingsModal,
    bankFormData,
    setBankFormData,
    handleUpdateBankSettings,
    showGatepassManagementModal,
    setShowGatepassManagementModal,
    showHostelSettingsModal,
    setShowHostelSettingsModal,
    hostelsConfig,
    setHostelsConfig,
    handleCreateHostel,
    handleDeleteHostelConfig,
    handleUpdateHostelConfig,
    handleUpdateHostelMode,
    updatingHostelId,
    handleSyncAllStudents,
    showDBExportModal,
    setShowDBExportModal,
    isExportingDB,
    handleDBExport,
    showTemplateModal,
    showVersionHistoryModal,
    showChangePreviewModal,
    setShowChangePreviewModal,
    setPendingFormBuilderChanges,
    pendingFormBuilderChanges,
    confirmUpdateFormBuilder,
    showRenewalModal,
    setShowRenewalModal,
    paymentMethod,
    setPaymentMethod,
    selectedPlanMonths,
    setSelectedPlanMonths,
    utrNumber,
    setUtrNumber,
    subscriptionStatus,
    isProcessingPayment,
    isSubmittingDirect,
    handleRazorpayRenewal,
    handleDirectPaymentSubmit,
    showHomeLeaveModal,
    homeLeaveModalStudent,
    selectedRoom,
    homeLeaveFromDate,
    setHomeLeaveFromDate,
    homeLeaveToDate,
    setHomeLeaveToDate,
    homeLeaveReasonCategory,
    setHomeLeaveReasonCategory,
    homeLeaveCustomReason,
    setHomeLeaveCustomReason,
    setHomeLeaveReason,
    isLeaveReasonDropdownOpen,
    setIsLeaveReasonDropdownOpen,
    isSubmittingHomeLeave,
    setShowHomeLeaveModal,
    setHomeLeaveModalStudent,
    handleConfirmHomeLeave,
    editLeaveModalData,
    setEditLeaveModalData,
    isSubmittingEditLeave,
    handleSaveEditedLeave,
    activeConsentVideoUrl,
    payments,
    excelTemplate,
    downloadExcelSample,
    handleExcelUpload,
    formatDateDDMMYYYY,
    formatDateTimeDDMMYYYY,
    isWarden,
    wardenHostelName,
    loading,
    zoomedImage,
    setSearchQuery,
    filteredBiometricStudents,
    selectedBiometricSet,
    uniqueBiometricHostels,
    biometricHostelCounts,
    biometricSemesterStats,
    allBiometricSemesterList,
    setBulkMarkStudentIds,
    setShowExportPreview,
    hostelFilter,
    handlePillDragStart,
    handlePillDragOver,
    handlePillDrop,
    hostels,
    setReviewingLog,
    fetchAttendanceLogs,
    setQrScanCooldownMinutes,
    handleBulkProfileLock,
    handleUpdateSettings,
    setEnableGateCameraScan,
  } = props;

  return (
    <>
      {selectedStudent && (
        <StudentDetailsModal
          isOpen={Boolean(selectedStudent)}
          onClose={() => setSelectedStudent(null)}
          selectedStudent={selectedStudent}
          setSelectedStudent={setSelectedStudent}
          allowDeanEditProfile={allowDeanEditProfile}
          allowDeanRemoveStudent={allowDeanRemoveStudent}
          canWardenEditSelectedStudent={canWardenEditSelectedStudent}
          canWardenRemoveSelectedStudent={canWardenRemoveSelectedStudent}
          title={title}
          showRemoveButton={showRemoveButton}
          normalizeFloorName={normalizeFloorName}
          attendanceCalendarMonth={attendanceCalendarMonth}
          setAttendanceCalendarMonth={setAttendanceCalendarMonth}
          deletingStudentId={deletingStudentId}
          filter={filter}
          gatePassCalendarMonth={gatePassCalendarMonth}
          setGatePassCalendarMonth={setGatePassCalendarMonth}
          gatePassViewMode={gatePassViewMode}
          setGatePassViewMode={setGatePassViewMode}
          homeLeaveCalendarMonth={homeLeaveCalendarMonth}
          setHomeLeaveCalendarMonth={setHomeLeaveCalendarMonth}
          homeLeaveViewMode={homeLeaveViewMode}
          setHomeLeaveViewMode={setHomeLeaveViewMode}
          hostelLocations={hostelLocations}
          isLoadingStudentHistory={isLoadingStudentHistory}
          isTogglingStatus={isTogglingStatus}
          permissions={permissions}
          presentStudentIds={presentStudentIds}
          savedFormBuilderConfig={savedFormBuilderConfig}
          selectedAttendanceDate={selectedAttendanceDate}
          setSelectedAttendanceDate={setSelectedAttendanceDate}
          selectedGatePassDate={selectedGatePassDate}
          setSelectedGatePassDate={setSelectedGatePassDate}
          selectedHomeLeaveDate={selectedHomeLeaveDate}
          setSelectedHomeLeaveDate={setSelectedHomeLeaveDate}
          setActiveConsentVideoUrl={setActiveConsentVideoUrl}
          setEditErrors={setEditErrors}
          setEditStudentForm={setEditStudentForm}
          setShowAttendanceModeSelector={setShowAttendanceModeSelector}
          setShowDeleteConfirm={setShowDeleteConfirm}
          setShowEditStudentModal={setShowEditStudentModal}
          setShowMonthAttendance={setShowMonthAttendance}
          setShowMonthHomeLeaves={setShowMonthHomeLeaves}
          setShowMonthOutings={setShowMonthOutings}
          setStudentAttendanceViewMode={setStudentAttendanceViewMode}
          setStudentHistoryTab={setStudentHistoryTab}
          setZoomedImage={setZoomedImage}
          showAttendanceModeSelector={showAttendanceModeSelector}
          showMonthAttendance={showMonthAttendance}
          showMonthHomeLeaves={showMonthHomeLeaves}
          showMonthOutings={showMonthOutings}
          studentAttendanceViewMode={studentAttendanceViewMode}
          studentAttendances={studentAttendances}
          studentGatePasses={studentGatePasses}
          studentHistoryTab={studentHistoryTab}
          studentHomeLeaves={studentHomeLeaves}
          studentPermissionsList={studentPermissionsList}
          handleManualToggle={handleManualToggle}
          handleResetDeviceID={handleResetDeviceID}
          handleToggleProfileLock={handleToggleProfileLock}
          handleUpdateAttendanceMode={handleUpdateAttendanceMode}
          openEditLeaveModal={openEditLeaveModal}
          formatWardenDisplayName={formatWardenDisplayName}
          getHostelCategory={getHostelCategory}
          formatGateDisplayName={formatGateDisplayName}
        />
      )}

      {
        showDeleteConfirm && selectedStudent && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowDeleteConfirm(false)}>

            <div className="bg-white rounded-lg max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>

              <h3 className="ui-page-title font-semibold text-foreground mb-2">Confirm Deletion</h3>

              <p className="text-sm text-secondary mb-6">

                Are you sure you want to remove <strong>{selectedStudent.name}</strong>? This action will permanently delete the student from the database and Firebase Auth. This cannot be undone.

              </p>

              <div className="flex gap-3 justify-end">

                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 rounded-lg border border-solid border-[#9CA3AF] bg-white text-foreground font-medium transition-colors hover:bg-filler"
                >

                  Cancel

                </button>

                <button
                  onClick={() => handleDeleteStudent(selectedStudent._id || selectedStudent.id)}
                  disabled={deletingStudentId === (selectedStudent._id || selectedStudent.id)}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium transition-colors hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >

                  {deletingStudentId === selectedStudent.id ? "Removing..." : "Remove Student"}

                </button>

              </div>

            </div>

          </div>
        )
      }

      {showMarkBulkConfirm && (
        <BulkMarkConfirmModal
          isOpen={showMarkBulkConfirm}
          studentCount={bulkMarkStudentIds.length}
          onClose={() => {
            setShowMarkBulkConfirm(false);
            setBulkMarkStudentIds([]);
          }}
          onConfirm={async () => {
            setShowMarkBulkConfirm(false);
            const ids = [...bulkMarkStudentIds];
            setBulkMarkStudentIds([]);
            await executeMarkBulkAttendance(ids);
          }}
        />
      )}

      {showUnmarkConfirm && unmarkTarget && (
        <UnmarkConfirmModal
          isOpen={Boolean(showUnmarkConfirm && unmarkTarget)}
          unmarkTarget={unmarkTarget}
          onClose={() => {
            setShowUnmarkConfirm(false);
            setUnmarkTarget(null);
          }}
          onConfirm={async () => {
            setShowUnmarkConfirm(false);
            const target = { ...unmarkTarget };
            setUnmarkTarget(null);
            if (target.attendanceId && target.studentId) {
              await executeUnmarkAttendance(target.attendanceId, target.studentId);
            } else {
              await executeUnmarkBulkAttendance(target.studentIds);
            }
          }}
        />
      )}

      {showExportOptionsModal && (
        <ExportOptionsModal
          isOpen={showExportOptionsModal}
          onClose={() => setShowExportOptionsModal(false)}
          onSelectOption={handleExportOption}
        />
      )}

      {showExportPreview && (
        <ExportPreviewModal
          isOpen={showExportPreview}
          onClose={() => setShowExportPreview(false)}
          exportPreviewData={exportPreviewData}
          exportType={exportType}
          isWarden={isWarden}
          wardenHostelName={wardenHostelName}
          attendanceHostelFilter={attendanceHostelFilter}
          hostelFilter={hostelFilter}
          formatHostelDisplay={formatHostelDisplay}
          formatDateDDMMYYYY={formatDateDDMMYYYY}
          selectedDate={selectedDate}
          selectedEndDate={selectedEndDate}
          EXPORT_COLUMNS={EXPORT_COLUMNS}
          selectedExportColumns={selectedExportColumns}
          setSelectedExportColumns={setSelectedExportColumns}
          draggedColumnIndex={draggedColumnIndex}
          handlePillDragStart={handlePillDragStart}
          handlePillDragOver={handlePillDragOver}
          handlePillDrop={handlePillDrop}
          confirmDownload={confirmDownload}
        />
      )}

      {showLocationModal && (
        <CampusLocationModal
          isOpen={showLocationModal}
          onClose={() => {
            setShowLocationModal(false);
            setIsLocationModalMaximized(false);
          }}
          editingLocationIndex={editingLocationIndex}
          locationForm={locationForm}
          setLocationForm={setLocationForm}
          isLocationChecking={isLocationChecking}
          getAccurateLocation={getAccurateLocation}
          gpsAccuracy={gpsAccuracy}
          lockProgress={lockProgress}
          isLocationModalMaximized={isLocationModalMaximized}
          setIsLocationModalMaximized={setIsLocationModalMaximized}
          mapType={mapType}
          setMapType={setMapType}
          showMapSwitcher={showMapSwitcher}
          setShowMapSwitcher={setShowMapSwitcher}
          mapZoom={mapZoom}
          setMapZoom={setMapZoom}
          isMeasuring={isMeasuring}
          setIsMeasuring={setIsMeasuring}
          measurePoints={measurePoints}
          setMeasurePoints={setMeasurePoints}
          measureDistance={measureDistance}
          setMeasureDistance={setMeasureDistance}
          isUpdatingSettings={isUpdatingSettings}
          onSave={handleSaveLocation}
        />
      )}

      {showEditStudentModal && (
        <EditStudentModal
          isOpen={showEditStudentModal}
          onClose={() => setShowEditStudentModal(false)}
          editStudentForm={editStudentForm}
          setEditStudentForm={setEditStudentForm}
          selectedStudent={selectedStudent}
          setSelectedStudent={setSelectedStudent}
          savedFormBuilderConfig={savedFormBuilderConfig}
          hostels={hostels}
          students={students}
          setStudents={setStudents}
          fetchStudents={fetchStudents}
          filter={filter}
          validateAndProcessBiometricPhoto={validateAndProcessBiometricPhoto}
        />
      )}

      {
        zoomedImage && (
          <div
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
            onClick={() => setZoomedImage(null)}
          >

            <button
              onClick={() => setZoomedImage(null)}
              className="absolute top-4 right-4 md:top-6 md:right-6 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 rounded-full p-2.5 transition-colors z-[101]"
            >

              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>

            </button>

            <img
              src={zoomedImage}
              alt="Zoomed Profile"
              className="max-h-[85vh] max-w-[95vw] md:max-w-[80vw] object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />

          </div>
        )
      }

      {/* Face Verification Review Modal */}

      {reviewingLog && (
        <FaceVerificationReviewModal
          isOpen={Boolean(reviewingLog)}
          reviewingLog={reviewingLog}
          students={students}
          onClose={() => setReviewingLog(null)}
          showConfirm={showConfirm}
          onApproved={() => {
            setReviewingLog(null);
            fetchAttendanceLogs();
          }}
        />
      )}

      {/* Attendance Time Settings Modal */}

      {showAttendanceTimeModal && (
        <AttendanceTimeModal
          isOpen={showAttendanceTimeModal}
          onClose={() => setShowAttendanceTimeModal(false)}
          attendanceTimeSettings={attendanceTimeSettings}
          setAttendanceTimeSettings={setAttendanceTimeSettings}
          isUpdatingAttendanceTime={isUpdatingAttendanceTime}
          onSave={handleSaveAttendanceTime}
        />
      )}

      {showPasswordResetModal && (
        <StudentPasswordResetModal
          isOpen={showPasswordResetModal}
          onClose={() => setShowPasswordResetModal(false)}
          isUpdatingPassword={isUpdatingPassword}
          handleResetPassword={handleResetPassword}
        />
      )}

      {showBulkUpdateModal && (
        <BulkStudentUpdateModal
          isOpen={showBulkUpdateModal}
          onClose={() => setShowBulkUpdateModal(false)}
          bulkStudentsEditList={bulkStudentsEditList}
          setBulkStudentsEditList={setBulkStudentsEditList}
          hostelsConfig={hostelsConfig}
          bulkFillColumn={bulkFillColumn}
          setBulkFillColumn={setBulkFillColumn}
          bulkFillValue={bulkFillValue}
          setBulkFillValue={setBulkFillValue}
          exportBulkStudentsToExcel={exportBulkStudentsToExcel}
          handleBulkStudentsExcelUpload={handleBulkStudentsExcelUpload}
          handleBulkUpdateStudents={handleBulkUpdateStudents}
          isBulkUpdating={isBulkUpdating}
          formBuilderFields={formBuilderFields}
        />
      )}

      {showIdentifierModal && (
        <FaceIdentifierModal
          isOpen={showIdentifierModal}
          onClose={() => setShowIdentifierModal(false)}
          onSelectStudent={(student: any) => {
            const full = students.find((s: any) => (s.id || s._id) === student.id || s.registrationId === student.registrationId);

            if (full) {
              setSelectedStudent(full);
            } else {
              setSelectedStudent(student);
            }

            setShowIdentifierModal(false);
          }}
        />
      )}

      {showSystemSettingsModal && (
        <SystemSettingsModal
          isOpen={showSystemSettingsModal}
          onClose={() => setShowSystemSettingsModal(false)}
          activeSettingsTab={activeSettingsTab}
          setActiveSettingsTab={setActiveSettingsTab}
          allowDeanAddStudent={allowDeanAddStudent}
          allowDeanEditProfile={allowDeanEditProfile}
          allowDeanRemoveStudent={allowDeanRemoveStudent}
          allowWardenAddStudent={allowWardenAddStudent}
          allowWardenEditProfile={allowWardenEditProfile}
          allowWardenRemoveStudent={allowWardenRemoveStudent}
          allowBulkStudentUpdates={allowBulkStudentUpdates}
          allowBulkPermissionManagement={allowBulkPermissionManagement}
          enableManualAttendance={enableManualAttendance}
          enableGateCameraScan={enableGateCameraScan}
          enableVideoVoiceCall={enableVideoVoiceCall}
          enforceUniqueEmail={enforceUniqueEmail}
          enforceUniquePhone={enforceUniquePhone}
          enforceUniqueFace={enforceUniqueFace}
          aadhaarVerificationMode={aadhaarVerificationMode}
          enforceUniqueErpId={enforceUniqueErpId}
          prioritizeAssignedHostel={prioritizeAssignedHostel}
          allowEmergencyExitWithoutCooldown={allowEmergencyExitWithoutCooldown}
          requireUndertaking={requireUndertaking}
          undertakingText={undertakingText}
          setRequireUndertaking={setRequireUndertaking}
          setUndertakingText={setUndertakingText}
          saveUndertakingSettings={saveUndertakingSettings}
          qrScanCooldownMinutes={qrScanCooldownMinutes}
          setQrScanCooldownMinutes={setQrScanCooldownMinutes}
          handleUpdateQrCooldown={handleUpdateQrCooldown}
          wifiWhitelist={wifiWhitelist}
          setWifiWhitelist={setWifiWhitelist}
          deanName={deanName}
          setDeanName={setDeanName}
          deanEmail={deanEmail}
          setDeanEmail={setDeanEmail}
          deanPhone={deanPhone}
          setDeanPhone={setDeanPhone}
          superAdminPhone={superAdminPhone}
          setSuperAdminPhone={setSuperAdminPhone}
          deanNotifications={deanNotifications}
          superAdminNotifications={superAdminNotifications}
          parentNotifications={parentNotifications}
          studentNotifications={studentNotifications}
          handleToggleNotificationSetting={handleToggleNotificationSetting}
          tenantFormData={tenantFormData}
          setTenantFormData={setTenantFormData}
          isUpdatingTenant={isUpdatingTenant}
          handleUpdateTenantConfig={handleUpdateTenantConfig}
          bankFormData={bankFormData}
          setBankFormData={setBankFormData}
          handleUpdateBankSettings={handleUpdateBankSettings}
          formBuilderFields={formBuilderFields}
          setFormBuilderFields={setFormBuilderFields}
          formBuilderVersions={formBuilderVersions}
          setShowTemplateModal={setShowTemplateModal}
          setShowVersionHistoryModal={setShowVersionHistoryModal}
          handlePreviewFormBuilderHub={handlePreviewFormBuilderHub}
          handleFormBuilderDragStart={handleFormBuilderDragStart}
          handleFormBuilderDragOver={handleFormBuilderDragOver}
          handleFormBuilderDrop={handleFormBuilderDrop}
          handleUpdateFormBuilder={handleUpdateFormBuilder}
          activeAuditType={activeAuditType}
          biometricAuditSearch={biometricAuditSearch}
          setBiometricAuditSearch={setBiometricAuditSearch}
          biometricAuditHostel={biometricAuditHostel}
          setBiometricAuditHostel={setBiometricAuditHostel}
          biometricAuditSemester={biometricAuditSemester}
          setBiometricAuditSemester={setBiometricAuditSemester}
          biometricAuditDisplayLimit={biometricAuditDisplayLimit}
          setBiometricAuditDisplayLimit={setBiometricAuditDisplayLimit}
          selectedBiometricStudentIds={selectedBiometricStudentIds}
          setSelectedBiometricStudentIds={setSelectedBiometricStudentIds}
          auditResults={auditResults}
          isAuditing={isAuditing}
          handleAudit={handleAudit}
          handleBulkProfileLock={handleBulkProfileLock}
          isFlaggingBiometricRetake={isFlaggingBiometricRetake}
          handleToggleBiometricRetake={handleToggleBiometricRetake}
          newPassword={newPassword}
          setNewPassword={setNewPassword}
          showPassword={showPassword}
          setShowPassword={setShowPassword}
          isUpdatingPassword={isUpdatingPassword}
          handleChangePassword={handleChangePassword}
          developerPassword={developerPassword}
          newDeveloperPassword={newDeveloperPassword}
          setNewDeveloperPassword={setNewDeveloperPassword}
          showDeveloperPassword={showDeveloperPassword}
          setShowDeveloperPassword={setShowDeveloperPassword}
          handleToggleDeveloperSetting={handleToggleDeveloperSetting}
          isUpdatingSuperAdmin={isUpdatingSuperAdmin}
          handleUpdateSuperAdminCredentials={handleUpdateSuperAdminCredentials}
          hostels={hostels}
          students={students}
          fetchStudents={fetchStudents}
          subscriptionStatus={subscriptionStatus}
          payments={payments}
          loading={loading}
          isUpdatingSettings={isUpdatingSettings}
          handleUpdateSettings={handleUpdateSettings}
          setSelectedStudent={setSelectedStudent}
          setSearchQuery={setSearchQuery}
          filter={filter}
          notificationSettings={notificationSettings}
          overlapRadius={overlapRadius}
          title={title}
          showRemoveButton={showRemoveButton}
          formTemplates={formTemplates}
          selectedTemplateId={selectedTemplateId}
          setSelectedTemplateId={setSelectedTemplateId}
          filteredBiometricStudents={filteredBiometricStudents}
          selectedBiometricSet={selectedBiometricSet}
          uniqueBiometricHostels={uniqueBiometricHostels}
          biometricHostelCounts={biometricHostelCounts}
          biometricSemesterStats={biometricSemesterStats}
          allBiometricSemesterList={allBiometricSemesterList}
        />
      )}
      {showBankSettingsModal && (
        <BankSettingsModal
          isOpen={showBankSettingsModal}
          onClose={() => setShowBankSettingsModal(false)}
          bankFormData={bankFormData}
          setBankFormData={setBankFormData}
          onSave={handleUpdateBankSettings}
        />
      )}

      {showGatepassManagementModal && (
        <GatepassManagementModal
          isOpen={showGatepassManagementModal}
          onClose={() => setShowGatepassManagementModal(false)}
          onGatesUpdated={(updatedGates) => {
            const hasCamera = updatedGates.some((g: any) => g.mode === "camera");
            setEnableGateCameraScan(hasCamera);
          }}
          qrScanCooldownMinutes={qrScanCooldownMinutes}
          setQrScanCooldownMinutes={setQrScanCooldownMinutes}
          handleUpdateQrCooldown={handleUpdateQrCooldown}
          allowEmergencyExitWithoutCooldown={allowEmergencyExitWithoutCooldown}
          onToggleEmergencyOuting={(checked) =>
            handleToggleDeveloperSetting("allowEmergencyExitWithoutCooldown", checked)
          }
        />
      )}

      {showHostelSettingsModal && (
        <HostelManagementModal
          hostels={hostels}
          hostelsConfig={hostelsConfig}
          wardenAccounts={wardenAccounts}
          globalWardenPassword={globalWardenPassword}
          onClose={() => setShowHostelSettingsModal(false)}
          updatingHostelId={updatingHostelId}
          formatHostelDisplay={formatHostelDisplay}
          handleCreateHostel={handleCreateHostel}
          handleUpdateHostelConfig={handleUpdateHostelConfig}
          handleDeleteHostelConfig={handleDeleteHostelConfig}
          handleManageWardenAccount={handleManageWardenAccount}
          handleUpdateHostelMode={handleUpdateHostelMode}
          handleSyncAllStudents={handleSyncAllStudents}
          wifiWhitelist={wifiWhitelist}
          students={students}
        />
      )}

      {/* Database Export Modal */}

      {showDBExportModal && (
        <DatabaseExportModal
          isOpen={showDBExportModal}
          onClose={() => setShowDBExportModal(false)}
          isExportingDB={isExportingDB}
          handleDBExport={handleDBExport}
        />
      )}

      {/* =================== FORM TEMPLATE SELECTOR MODAL =================== */}
      {showTemplateModal && (
        <FormTemplateModal
          isOpen={showTemplateModal}
          onClose={() => setShowTemplateModal(false)}
          formTemplates={formTemplates}
          excelTemplate={excelTemplate}
          selectedTemplateId={selectedTemplateId}
          setSelectedTemplateId={setSelectedTemplateId}
          handleExcelUpload={handleExcelUpload}
          downloadExcelSample={downloadExcelSample}
          formBuilderFields={formBuilderFields}
          showConfirm={showConfirm}
          handleUpdateFormBuilder={handleUpdateFormBuilder}
        />
      )}

      {/* =================== FORM VERSION HISTORY MODAL =================== */}
      {showVersionHistoryModal && (
        <FormVersionHistoryModal
          isOpen={showVersionHistoryModal}
          onClose={() => setShowVersionHistoryModal(false)}
          formBuilderVersions={formBuilderVersions}
          formatDateTimeDDMMYYYY={formatDateTimeDDMMYYYY}
          showConfirm={showConfirm}
          handleUpdateFormBuilder={handleUpdateFormBuilder}
          showToast={showToast}
        />
      )}

      {/* Change Preview Modal */}
      {showChangePreviewModal && pendingFormBuilderChanges && (
        <FormChangePreviewModal
          isOpen={Boolean(showChangePreviewModal && pendingFormBuilderChanges)}
          onClose={() => {
            setShowChangePreviewModal(false);
            setPendingFormBuilderChanges(null);
          }}
          savedFormBuilderConfig={savedFormBuilderConfig}
          pendingFormBuilderChanges={pendingFormBuilderChanges}
          isSavingSystemSettings={isSavingSystemSettings}
          confirmUpdateFormBuilder={confirmUpdateFormBuilder}
        />
      )}

      {/* ⚡ SUBSCRIPTION RENEWAL MODAL */}

      {showRenewalModal && (
        <SubscriptionRenewalModal
          isOpen={showRenewalModal}
          onClose={() => setShowRenewalModal(false)}
          paymentMethod={paymentMethod}
          setPaymentMethod={setPaymentMethod}
          selectedPlanMonths={selectedPlanMonths}
          setSelectedPlanMonths={setSelectedPlanMonths}
          utrNumber={utrNumber}
          setUtrNumber={setUtrNumber}
          students={students}
          subscriptionStatus={subscriptionStatus}
          isProcessingPayment={isProcessingPayment}
          isSubmittingDirect={isSubmittingDirect}
          handleRazorpayRenewal={handleRazorpayRenewal}
          handleDirectPaymentSubmit={handleDirectPaymentSubmit}
          title={title}
        />
      )}

      {showHomeLeaveModal && homeLeaveModalStudent && (
        <HomeLeaveModal
          isOpen={Boolean(showHomeLeaveModal && homeLeaveModalStudent)}
          student={homeLeaveModalStudent}
          selectedRoom={selectedRoom}
          fromDate={homeLeaveFromDate}
          setFromDate={setHomeLeaveFromDate}
          toDate={homeLeaveToDate}
          setToDate={setHomeLeaveToDate}
          reasonCategory={homeLeaveReasonCategory}
          setReasonCategory={setHomeLeaveReasonCategory}
          customReason={homeLeaveCustomReason}
          setCustomReason={setHomeLeaveCustomReason}
          setReason={setHomeLeaveReason}
          isDropdownOpen={isLeaveReasonDropdownOpen}
          setIsDropdownOpen={setIsLeaveReasonDropdownOpen}
          isSubmitting={isSubmittingHomeLeave}
          onClose={() => {
            setShowHomeLeaveModal(false);
            setHomeLeaveModalStudent(null);
          }}
          onConfirm={handleConfirmHomeLeave}
        />
      )}

      {/* ✏️ Edit Leave Dates & Reason Modal (Global - Accessible from All Tabs) */}
      {editLeaveModalData && (
        <EditLeaveModal
          isOpen={Boolean(editLeaveModalData)}
          data={editLeaveModalData}
          setData={setEditLeaveModalData}
          isSubmitting={isSubmittingEditLeave}
          onClose={() => setEditLeaveModalData(null)}
          onSave={handleSaveEditedLeave}
        />
      )}

      {activeConsentVideoUrl && (
        <ParentConsentVideoModal
          url={activeConsentVideoUrl}
          onClose={() => setActiveConsentVideoUrl(null)}
        />
      )}


    </>
  );
}
