import React from "react";
import { FileSpreadsheet, Download, Upload, X } from "lucide-react";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsImportTablesCsvModal: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
  const {
    isImportCsvModalOpen,
    setIsImportCsvModalOpen,
    importCsvMode,
    setImportCsvMode,
    importCsvFile,
    setImportCsvFile,
    importCsvContent,
    setImportCsvContent,
    isSubmittingImportCsv,
    importResult,
    handleImportCsv,
    handleDownloadSampleCsv,
  } = ctrl;
  return (
    <>
      {/* MODAL 2: IMPORT TABLES CSV / EXCEL */}
      {isImportCsvModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-4 text-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-heading flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>Nhập Bàn Ăn Hàng Loạt (Excel / CSV)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Khởi tạo nhanh danh sách bàn ăn và liên kết trạm dừng từ tệp
                  mẫu.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsImportCsvModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {/* Mode Selector Tabs */}
            <div className="flex items-center justify-between">
              <div className="flex gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setImportCsvMode("upload")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    importCsvMode === "upload"
                      ? "bg-white text-blue-700 shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  Tải Lên File (.csv)
                </button>
                <button
                  type="button"
                  onClick={() => setImportCsvMode("text")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    importCsvMode === "text"
                      ? "bg-white text-blue-700 shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  Dán Nội Dung CSV
                </button>
              </div>
              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải file mẫu CSV</span>
              </button>
            </div>
            {/* Tab 1: Upload File */}
            {importCsvMode === "upload" ? (
              <div className="space-y-2">
                <label className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all bg-slate-50/50 hover:bg-blue-50/20">
                  <Upload className="w-6 h-6 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-700">
                    {importCsvFile
                      ? importCsvFile.name
                      : "Chọn hoặc kéo thả file CSV vào đây"}
                  </span>
                  <span className="text-xs text-slate-400">
                    Định dạng file: .csv (phân cách phẩy hoặc chấm phẩy)
                  </span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setImportCsvFile(e.target.files[0]);
                      }
                    }}
                  />
                </label>
              </div>
            ) : (
              /* Tab 2: Text Input */
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Nội dung CSV (Header: TableNo,TableName,Capacity,StationName)
                </label>
                <textarea
                  rows={5}
                  value={importCsvContent}
                  onChange={(e) => setImportCsvContent(e.target.value)}
                  placeholder={"TableNo,TableName,Capacity,StationName\nT01,Bàn 01,4,ST_TABLE_01"}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-mono text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            )}
            {/* Import Result Stats */}
            {importResult && (
              <div
                className={`p-3 rounded-xl border text-xs space-y-1 ${
                  importResult.success
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : "bg-rose-50 border-rose-200 text-rose-900"
                }`}
              >
                <div className="font-bold flex items-center justify-between">
                  <span>Kết quả xử lý:</span>
                  <span>
                    Tạo: {importResult.totalCreated} • Bỏ qua:{" "}
                    {importResult.totalSkipped}
                  </span>
                </div>
                {importResult.messages && importResult.messages.length > 0 && (
                  <div className="max-h-24 overflow-y-auto text-xs font-mono space-y-0.5 pt-1 border-t border-emerald-200/60">
                    {importResult.messages.slice(0, 6).map((msg, idx) => (
                      <div key={idx}>• {msg}</div>
                    ))}
                    {importResult.messages.length > 6 && (
                      <div>
                        ... và {importResult.messages.length - 6} thông báo
                        khác.
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsImportCsvModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={
                  isSubmittingImportCsv ||
                  (importCsvMode === "upload" && !importCsvFile) ||
                  (importCsvMode === "text" && !importCsvContent.trim())
                }
                onClick={handleImportCsv}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 shadow-md shadow-emerald-500/10 cursor-pointer"
              >
                {isSubmittingImportCsv ? "Đang Nhập..." : "Bắt Đầu Nhập Bàn"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
