package com.rotemDemo.common.util;

import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.DataFormat;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.HorizontalAlignment;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.VerticalAlignment;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.streaming.SXSSFWorkbook;

public final class ExcelToastGridUtil {
	
    private ExcelToastGridUtil() {
    }

    public static byte[] makeToastGridXlsx(Map<String, Object> body) throws Exception {
        if (body == null) {
            throw new IllegalArgumentException("body is null");
        }

        Map<String, Object> meta = asMap(body.get("fileInfo"));
        List<Map<String, Object>> columns = asListMap(body.get("columns"));
        List<Map<String, Object>> rows = asListMap(body.get("rows"));

        List<Map<String, Object>> complexColumns = asListMap(body.get("complexColumns"));
        boolean hasComplex = !complexColumns.isEmpty();

        if (rows.isEmpty()) {
            throw new IllegalArgumentException("rows is required");
        }

        String sheetName = sanitizeSheetName(str(meta.getOrDefault("sheetName", "Sheet1")));

        // rowNum column
        List<Map<String, Object>> exportColumns = new ArrayList<>(columns.size() + 1);
        
        Boolean nonExcelNo = (Boolean) body.get("nonExcelNo");

        if (Boolean.FALSE.equals(nonExcelNo) || nonExcelNo == null) {
			Map<String, Object> noCol = new HashMap<>();
			noCol.put("name", "__no");
			noCol.put("header", "No.");
			noCol.put("align", "center");
			noCol.put("width", 70);
			exportColumns.add(noCol);
        }

        exportColumns.addAll(columns);

        SXSSFWorkbook wb = new SXSSFWorkbook(200);
        try (ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet(sheetName);
            Styles styles = new Styles(wb);

            int rowIdx = 0;

            // header rows
            int headerStartRow = rowIdx;

            Row topHeaderRow = sheet.createRow(rowIdx++);
            Row bottomHeaderRow = hasComplex ? sheet.createRow(rowIdx++) : null;

            // header group map
            Map<String, String> colToGroup = new HashMap<>();
            if (hasComplex) {
                for (Map<String, Object> cc : complexColumns) {
                    String groupHeader = str(cc.get("header"));
                    List<String> childNames = toStringList(cc.get("childNames"));
                    if (!hasText(groupHeader) || childNames.isEmpty()) {
                        continue;
                    }

                    for (String child : childNames) {
                        colToGroup.put(child, groupHeader);
                    }
                }
            }

            // header + width
            for (int i = 0; i < exportColumns.size(); i++) {
                Map<String, Object> col = exportColumns.get(i);
                String colName = str(col.get("name"));
                String header = hasText(str(col.get("header"))) ? str(col.get("header")) : colName;

                int width = toInt(col.get("width"), 120);
                int excelWidthChars = Math.max(10, (int) Math.floor(width / 6.0));
                sheet.setColumnWidth(i, excelWidthChars * 256);

                if (!hasComplex) {
                    Cell cell = topHeaderRow.createCell(i);
                    cell.setCellValue(header);
                    cell.setCellStyle(styles.header);
                    continue;
                }

                String group = colToGroup.get(colName);

                if (group != null) {
                    Cell top = topHeaderRow.createCell(i);
                    top.setCellValue(group);
                    top.setCellStyle(styles.header);

                    Cell bottom = bottomHeaderRow.createCell(i);
                    bottom.setCellValue(header);
                    bottom.setCellStyle(styles.header);
                } else {
                    // no group column
                    Cell top = topHeaderRow.createCell(i);
                    top.setCellValue(header);
                    top.setCellStyle(styles.header);

                    Cell bottom = bottomHeaderRow.createCell(i);
                    bottom.setCellValue("");
                    bottom.setCellStyle(styles.header);

                    sheet.addMergedRegion(new CellRangeAddress(headerStartRow, headerStartRow + 1, i, i));
                }
            }

            // group header merge
            if (hasComplex) {
                int start = 0;
                while (start < exportColumns.size()) {
                    String colName = str(exportColumns.get(start).get("name"));
                    String group = colToGroup.get(colName);

                    if (group == null) {
                        start++;
                        continue;
                    }

                    int end = start;
                    while (end + 1 < exportColumns.size()) {
                        String nextName = str(exportColumns.get(end + 1).get("name"));
                        String nextGroup = colToGroup.get(nextName);
                        if (!group.equals(nextGroup)) {
                            break;
                        }
                        end++;
                    }

                    if (end > start) {
                        sheet.addMergedRegion(new CellRangeAddress(headerStartRow, headerStartRow, start, end));
                    }

                    start = end + 1;
                }
            }

            // data rows
            int rowNo = 1;

            // rowSpan & colSpan 관련
            int dataStartIdx = rowIdx;
            int totalRowSpanStartIdx = 0;
            int totalColSpan = (body.get("totalColSpan") instanceof Number n) ? n.intValue() : 0;
            boolean totalMultiSpan = (body.get("totalMultiSpan") instanceof Boolean b) && b;
            // 소계 행 가로 병합: subTotalMergeStart ~ subTotalMergeEnd 컬럼 인덱스
            int subTotalMergeStart = (body.get("subTotalMergeStart") instanceof Number n) ? n.intValue() : -1;
            int subTotalMergeEnd   = (body.get("subTotalMergeEnd")   instanceof Number n) ? n.intValue() : -1;

            for (Map<String, Object> data : rows) {
                Row r = sheet.createRow(rowIdx++);

                for (int i = 0; i < exportColumns.size(); i++) {
                    Map<String, Object> col = exportColumns.get(i);
                    String colName = str(col.get("name"));
                    String align = str(col.get("align"));

                    Cell cell = r.createCell(i);

                    // first column: row number
                    if ("__no".equals(colName)) {
                        cell.setCellValue(rowNo);
                        cell.setCellStyle(styles.noCenter);
                        continue;
                    }

                    Object v = data.get(colName);

                    if (v == null) {
                        cell.setCellValue("");
                        cell.setCellStyle(styles.byAlign(align));
                        continue;
                    }

                    Map<String, Object> valueMap = asMap(col.get("valueMap"));
                    if (!valueMap.isEmpty()) {
                        Object mapped = valueMap.get(String.valueOf(v));
                        if (mapped != null) v = mapped;
                    }

                    String s = String.valueOf(v);
                    cell.setCellValue(s);
                    cell.setCellStyle(styles.byAlign(align));
                }
				
                //Total이 있을 경우 colSpan
                boolean isTotal = (data.get("isSummary") instanceof Boolean b) && b;
                
                if (isTotal && totalColSpan > 0 && !totalMultiSpan) {
                	Cell firstCell = r.getCell(0);
                	firstCell.setCellStyle(styles.header);
                	CellRangeAddress region = new CellRangeAddress(rowIdx-1, rowIdx-1, 0, totalColSpan);
                    sheet.addMergedRegion(region);
                }
                
                // 소계(isProjectSummary) 행 가로 병합
                boolean isSubTotal = (data.get("isProjectSummary") instanceof Boolean b) && b;
                if (isSubTotal && subTotalMergeStart >= 0 && subTotalMergeEnd > subTotalMergeStart) {
                    Cell firstCell = r.getCell(subTotalMergeStart);
                    if (firstCell != null) firstCell.setCellStyle(styles.header);
                    sheet.addMergedRegion(new CellRangeAddress(rowIdx-1, rowIdx-1, subTotalMergeStart, subTotalMergeEnd));
                }

                //Total이 그룹화되어 복수Row일 때 rowSpan 시작 Index
                boolean tRowSpanStart = (data.get("totalRowSpanStart") instanceof Boolean b) && b;
				if (tRowSpanStart) totalRowSpanStartIdx = rowIdx;
				
                rowNo++;
            }
            
            //row가 동일 값일 경우 병합
			for (int colIdx = 0; colIdx < exportColumns.size(); colIdx++) {
				Map<String, Object> col = exportColumns.get(colIdx);
				
				boolean isRowSpan = Boolean.TRUE.equals(col.get("rowSpan"));
				if (isRowSpan) applySmartRowSpan(sheet, colIdx, dataStartIdx, rows.size() + 1);
			}
            
			//Total이 그룹화되어 복수Row일 때 병합
			if (totalRowSpanStartIdx > 0 && totalColSpan > 0 && Boolean.TRUE.equals(totalMultiSpan)) {
				Row row = sheet.getRow(totalRowSpanStartIdx-1);
				Cell firstCell = row.getCell(0);
            	firstCell.setCellStyle(styles.header);
				sheet.addMergedRegion(new CellRangeAddress(totalRowSpanStartIdx-1, rowNo, 0, totalColSpan)); 
			}
            
            wb.write(bos);
            return bos.toByteArray();
        } finally {
            try {
                wb.close();
            } catch (Exception ignore) {
            }
            wb.dispose();
        }
    }
    
    private static void applySmartRowSpan(Sheet sheet, int colIdx, int start, int end) {
        int groupStart = start;
        
        for (int i = start + 1; i <= end; i++) {
            boolean isEnd = (i == end);
            
            boolean isCurrentTotalRow = false;
            
            Row currentRow = sheet.getRow(i);
            
            if (currentRow != null) {
            	// 현재 행이 합계행(Total)인지 먼저 확인
                if (isTotalRow(sheet, i, 0, "Total")) isCurrentTotalRow = true;
                
                // 값 비교 병함 시작 Row(val1)와 현재 값(val2)을 비교
                String val1 = getCellVal(sheet, groupStart, colIdx);
                String val2 = isEnd ? null : getCellVal(sheet, i, colIdx);

                // 병합을 '끊어야' 하는 조건 (마지막이거나, 합계행이거나, 값이 다르거나)
                if (isEnd || isCurrentTotalRow || !val1.equals(val2)) {
                    // i-1까지가 현재까지의 그룹 구간임 (단, i가 합계행이면 i-1까지만 묶음)
                    int groupEnd = i - 1;
                    
                    // rowSpan됨
                    if (groupStart < groupEnd) {
                        CellRangeAddress region = new CellRangeAddress(groupStart, groupEnd, colIdx, colIdx);
                        sheet.addMergedRegion(region);
                    }

                    // 4. 다음 시작점 설정
                    if (isCurrentTotalRow) {
                        // 합계행 자체는 병합에서 제외하고, 그 다음 행부터 다시 그룹 시작
                        groupStart = i + 1;
                    } else {
                        groupStart = i;
                    }
                }
            }
        }
    }
    
	// 합계 행인지 판단
	private static boolean isTotalRow(Sheet sheet, int rowIdx, int colIdex, String totalStr) {
		Row row = sheet.getRow(rowIdx);
		if (row == null) return false;
		
		String statusVal = getCellVal(sheet, rowIdx, colIdex);
		if (statusVal == null) return false;
		
		return statusVal.contains(totalStr);
	}
    
	//현재 column의 값을 가져옴
    private static String getCellVal(Sheet sheet, int r, int c) {
        Row row = sheet.getRow(r);
        return (row == null || row.getCell(c) == null) ? "" : row.getCell(c).toString();
    }
    
    // helpers
    @SuppressWarnings("unchecked")
    private static Map<String, Object> asMap(Object o) {
        return (o instanceof Map) ? (Map<String, Object>) o : new HashMap<>();
    }

    @SuppressWarnings("unchecked")
    private static List<Map<String, Object>> asListMap(Object o) {
        if (!(o instanceof List)) {
            return Collections.emptyList();
        }
        List<?> list = (List<?>) o;
        List<Map<String, Object>> out = new ArrayList<>();
        for (Object it : list) {
            if (it instanceof Map) {
                out.add((Map<String, Object>) it);
            }
        }
        return out;
    }

    private static List<String> toStringList(Object o) {
        if (!(o instanceof List)) {
            return Collections.emptyList();
        }
        List<?> list = (List<?>) o;
        List<String> out = new ArrayList<>();
        for (Object it : list) {
            if (it != null) {
                out.add(String.valueOf(it));
            }
        }
        return out;
    }

    private static String str(Object o) {
        return o == null ? "" : String.valueOf(o);
    }

    private static boolean hasText(String s) {
        return s != null && !s.trim().isEmpty();
    }

    private static int toInt(Object o, int def) {
        if (o == null) {
            return def;
        }
        try {
            return Integer.parseInt(String.valueOf(o));
        } catch (Exception e) {
            return def;
        }
    }

    private static String sanitizeSheetName(String name) {
        String safe = hasText(name) ? name : "Sheet1";
        safe = safe.replaceAll("[\\[\\]:*?/\\\\]", "_");
        if (safe.length() > 31) {
            safe = safe.substring(0, 31);
        }
        if (!hasText(safe)) {
            safe = "Sheet1";
        }
        return safe;
    }

    private static class Styles {
        final CellStyle header;
        final CellStyle left;
        final CellStyle center;
        final CellStyle right;
        final CellStyle noCenter;

        Styles(Workbook wb) {
            header = wb.createCellStyle();
            Font hf = wb.createFont();
            hf.setBold(true);
            header.setFont(hf);
            header.setAlignment(HorizontalAlignment.CENTER);
            header.setVerticalAlignment(VerticalAlignment.CENTER);
            header.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
            header.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            setThinBorder(header);

            left = wb.createCellStyle();
            left.setAlignment(HorizontalAlignment.LEFT);
            left.setVerticalAlignment(VerticalAlignment.CENTER);
            setThinBorder(left);

            center = wb.createCellStyle();
            center.setAlignment(HorizontalAlignment.CENTER);
            center.setVerticalAlignment(VerticalAlignment.CENTER);
            setThinBorder(center);

            right = wb.createCellStyle();
            right.setAlignment(HorizontalAlignment.RIGHT);
            right.setVerticalAlignment(VerticalAlignment.CENTER);
            setThinBorder(right);

            noCenter = wb.createCellStyle();
            noCenter.cloneStyleFrom(center);
            DataFormat df2 = wb.createDataFormat();
            noCenter.setDataFormat(df2.getFormat("0"));
        }

        CellStyle byAlign(String align) {
            if ("right".equalsIgnoreCase(align)) {
                return right;
            }
            if ("center".equalsIgnoreCase(align)) {
                return center;
            }
            return left;
        }

        private static void setThinBorder(CellStyle s) {
            s.setBorderTop(BorderStyle.THIN);
            s.setBorderBottom(BorderStyle.THIN);
            s.setBorderLeft(BorderStyle.THIN);
            s.setBorderRight(BorderStyle.THIN);
        }
    }
}
