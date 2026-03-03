/**
 * Utility function to export data to Excel format
 * Uses xlsx library to create proper Excel (.xlsx) files
 */

import * as XLSX from 'xlsx';

export interface ExportColumn<T> {
  key: keyof T | string;
  header: string;
  accessor?: (row: T) => any;
}

export function exportToExcel<T extends Record<string, any>>(
  data: T[],
  columns: ExportColumn<T>[],
  filename: string = "export.xlsx"
) {
  if (!data || data.length === 0) {
    alert("No data to export");
    return;
  }

  // Prepare worksheet data
  const worksheetData = data.map((row) => {
    const rowData: Record<string, any> = {};
    columns.forEach((col) => {
      let value: any;
      
      if (col.accessor) {
        value = col.accessor(row);
      } else if (col.key in row) {
        value = row[col.key as string];
      } else {
        value = "";
      }

      // Handle null/undefined
      rowData[col.header] = value ?? "";
    });
    return rowData;
  });

  // Create workbook and worksheet
  const worksheet = XLSX.utils.json_to_sheet(worksheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

  // Set column widths for better readability
  const maxWidths: number[] = [];
  columns.forEach((col, colIndex) => {
    let maxLength = col.header.length;
    data.forEach((row) => {
      let value: any;
      if (col.accessor) {
        value = col.accessor(row);
      } else if (col.key in row) {
        value = row[col.key as string];
      }
      const cellValue = String(value ?? "").length;
      if (cellValue > maxLength) {
        maxLength = cellValue;
      }
    });
    maxWidths.push(Math.min(maxLength + 2, 50)); // Cap at 50 characters
  });

  worksheet['!cols'] = maxWidths.map((w) => ({ wch: w }));

  // Generate Excel file and download
  const finalFilename = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
  XLSX.writeFile(workbook, finalFilename);
}

