import { useState } from 'react';
import { useHospital } from '../context/HospitalContext';
import { isSafeHttpUrl } from '../lib/rbac';
import {
  Download,
  ExternalLink,
  ChevronRight,
  FlaskConical,
  Upload,
  CheckCircle2,
  FileText,
  Eye,
  X,
  Loader2,
} from 'lucide-react';

export const LaboratoryView = () => {
  const {
    currentRole,
    currentUser,
    hasPermission,
    labReports,
    uploadLabReport,
    approveLabReport,
  } = useHospital();

  const [selectedReportId, setSelectedReportId] = useState(null);
  const [resultValue, setResultValue] = useState('');
  const [referenceRange, setReferenceRange] = useState('Normal Reference Range');
  const [remarks, setRemarks] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [previewReport, setPreviewReport] = useState(null);

  // Strict Patient Data Scoping: Patients ONLY see their own lab reports
  const scopedReports =
    currentRole === 'Patient'
      ? labReports.filter((r) => r.patientId === currentUser?.patientCode)
      : labReports;

  const activeReport =
    scopedReports.find((r) => r.dbId === selectedReportId) || scopedReports[0] || null;

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!activeReport) return;

    setUploading(true);
    const res = await uploadLabReport({
      reportDbId: activeReport.dbId,
      resultValue: resultValue.trim() || 'Within Normal Limits',
      referenceRange: referenceRange.trim() || 'Normal Reference Range',
      remarks: remarks.trim() || 'Specimen analyzed and verified.',
      file: selectedFile,
    });
    setUploading(false);

    if (res?.success) {
      setResultValue('');
      setRemarks('');
      setSelectedFile(null);
    }
  };

  return (
    <div className="space-y-10 sm:space-y-12 pb-20 animate-fade-in max-w-6xl mx-auto text-slate-800">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 sm:pb-8 border-b border-slate-200/70">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 flex items-center gap-3.5 leading-snug">
            <FlaskConical className="w-8 h-8 text-[#163956] shrink-0" />
            <span>
              {currentRole === 'Patient'
                ? 'My Diagnostic Lab Reports'
                : currentRole === 'Laboratory Technician'
                ? 'Laboratory Workbench & Report Uploads'
                : 'Diagnostic Laboratory Reports'}
            </span>
          </h1>
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-500 mt-2">
            <span>Laboratory</span>
            <ChevronRight className="w-4 h-4 text-slate-300" />
            <span className="text-slate-800 font-medium">
              {currentRole === 'Patient'
                ? `Scoped to Patient ${currentUser?.patientCode || ''}`
                : 'Live Supabase Storage ("lab-reports")'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Split: Queue Table + Selected Report / Upload Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: All Scoped Lab Orders & Reports */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-7 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {currentRole === 'Patient' ? 'My Lab Orders & Completed Reports' : 'Diagnostic Test Queue & Results'}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {scopedReports.length} record{scopedReports.length === 1 ? '' : 's'} synced from Supabase
              </p>
            </div>
          </div>

          {scopedReports.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              {currentRole === 'Patient'
                ? 'No diagnostic lab orders or reports exist for your Patient ID yet.'
                : 'No lab test orders have been requested by doctors yet.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm text-left">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-5 px-6">Test & ID</th>
                    <th className="py-5 px-6">Patient</th>
                    <th className="py-5 px-6">Status</th>
                    <th className="py-5 px-6">Report File</th>
                    <th className="py-5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {scopedReports.map((report) => {
                    const isSelected = activeReport?.dbId === report.dbId;
                    const hasValidFile = isSafeHttpUrl(report.fileUrl);
                    return (
                      <tr
                        key={report.dbId}
                        onClick={() => setSelectedReportId(report.dbId)}
                        className={`transition-colors cursor-pointer ${
                          isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50/60'
                        }`}
                      >
                        <td className="py-5 px-6">
                          <div className="font-bold text-slate-900">{report.test}</div>
                          <div className="font-mono text-xs text-slate-400">
                            {report.id} &bull; {report.requestDate}
                          </div>
                        </td>
                        <td className="py-5 px-6">
                          <div className="font-semibold text-slate-900">{report.patientName}</div>
                          <div className="font-mono text-xs text-slate-400">{report.patientId}</div>
                        </td>
                        <td className="py-5 px-6">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${
                              report.status === 'Completed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {report.status}
                          </span>
                          {report.reviewedBy && (
                            <div className="text-[11px] text-emerald-700 font-medium mt-1">
                              ✓ Signed by {report.reviewedBy}
                            </div>
                          )}
                        </td>
                        <td className="py-5 px-6">
                          {hasValidFile ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#163956]">
                              <FileText className="w-3.5 h-3.5" />
                              <span className="truncate max-w-[120px]">{report.fileName || 'Report File'}</span>
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">Not uploaded</span>
                          )}
                        </td>
                        <td className="py-5 px-6 text-right">
                          <div className="inline-flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            {hasValidFile && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setPreviewReport(report)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 text-[#163956] hover:bg-blue-100 text-xs font-semibold cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View</span>
                                </button>
                                <a
                                  href={report.fileUrl}
                                  download={report.fileName || `${report.id}.pdf`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#163956] text-white hover:bg-[#102a40] text-xs font-semibold"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Download</span>
                                </a>
                              </>
                            )}
                            {hasPermission('review_lab_results') &&
                              report.status === 'Completed' &&
                              !report.reviewedBy && (
                                <button
                                  type="button"
                                  onClick={() => approveLabReport(report.dbId)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Sign Off</span>
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Report Details & Lab Tech Upload Form */}
        <div className="bg-white p-7 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6 h-fit">
          {!activeReport ? (
            <div className="text-center py-8 text-xs text-slate-400">
              Select a diagnostic record to view details.
            </div>
          ) : (
            <>
              <div className="border-b border-slate-100 pb-4">
                <span className="font-mono text-xs font-bold text-[#163956]">{activeReport.id}</span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">{activeReport.test}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Patient: <strong className="text-slate-800">{activeReport.patientName}</strong> ({activeReport.patientId})
                </p>
                <p className="text-xs text-slate-400 mt-0.5">Requested by: {activeReport.requestedBy}</p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1.5">
                  <div className="text-slate-400 uppercase font-bold text-[10px]">Observed Result</div>
                  <div className="text-sm font-bold text-slate-900">
                    {activeReport.resultValue || 'Awaiting lab analysis'}
                  </div>
                  <div className="text-slate-500">Reference: {activeReport.referenceRange}</div>
                  {activeReport.remarks && (
                    <div className="text-slate-600 pt-1">Remarks: {activeReport.remarks}</div>
                  )}
                </div>

                {isSafeHttpUrl(activeReport.fileUrl) && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPreviewReport(activeReport)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-50 text-[#163956] hover:bg-blue-100 font-semibold cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>View File</span>
                    </button>
                    <a
                      href={activeReport.fileUrl}
                      download={activeReport.fileName || `${activeReport.id}.pdf`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#163956] text-white hover:bg-[#102a40] font-semibold"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download</span>
                    </a>
                  </div>
                )}
              </div>

              {/* Lab Technician Real File Upload Form */}
              {hasPermission('upload_lab_report') && (
                <form onSubmit={handleUploadSubmit} className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#163956]">
                    Enter Result & Upload Report (PDF / JPG / PNG)
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Observed Result Value *
                    </label>
                    <input
                      type="text"
                      required
                      value={resultValue}
                      onChange={(e) => setResultValue(e.target.value)}
                      placeholder="e.g. Hemoglobin 13.8 g/dL"
                      className="w-full h-11 px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Reference Range
                    </label>
                    <input
                      type="text"
                      value={referenceRange}
                      onChange={(e) => setReferenceRange(e.target.value)}
                      placeholder="e.g. 12.0 - 16.0 g/dL"
                      className="w-full h-11 px-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Clinical Remarks
                    </label>
                    <textarea
                      rows={2}
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Specimen notes & findings..."
                      className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Attach Diagnostic Report (PDF, JPG, PNG • Max 10 MB)
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#eaf1f7] file:text-[#163956] hover:file:bg-[#dbe7f2] cursor-pointer"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={uploading}
                    className="w-full h-12 bg-[#163956] hover:bg-[#102a40] disabled:opacity-50 text-white rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Uploading to Supabase Storage...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>Publish Result & Upload File</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      {/* Cross-Device Report File Viewer Modal */}
      {previewReport && isSafeHttpUrl(previewReport.fileUrl) && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-slate-900 text-base">{previewReport.test}</h3>
                <p className="text-xs text-slate-500">
                  {previewReport.patientName} ({previewReport.patientId}) &bull; {previewReport.fileName}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewReport.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Tab</span>
                </a>
                <a
                  href={previewReport.fileUrl}
                  download={previewReport.fileName || `${previewReport.id}.pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#163956] hover:bg-[#102a40] text-xs font-semibold text-white"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <button
                  onClick={() => setPreviewReport(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-100 p-4 overflow-auto flex items-center justify-center min-h-[420px]">
              {previewReport.fileMime?.startsWith('image/') ||
              /\.(jpg|jpeg|png)$/i.test(previewReport.fileName || '') ? (
                <img
                  src={previewReport.fileUrl}
                  alt={previewReport.test}
                  className="max-w-full max-h-[70vh] rounded-xl shadow-sm object-contain"
                />
              ) : (
                <iframe
                  src={previewReport.fileUrl}
                  title={previewReport.test}
                  className="w-full h-[70vh] rounded-xl bg-white border border-slate-200"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
