import { ReportExport } from "@/components/reports/report-export";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
} from "@/components/ui/data-table";

export function ReportSection({
  title,
  filename,
  headers,
  rows,
}: {
  title: string;
  filename: string;
  headers: string[];
  rows: Record<string, string | number>[];
}) {
  return (
    <SectionCard
      title={title}
      action={<ReportExport title={title} filename={filename} headers={headers} rows={rows} />}
    >
      {rows.length === 0 ? (
        <EmptyState title="Kayıt yok" description="Bu dönem için veri bulunamadı." />
      ) : (
        <DataTable minWidth={640}>
          <DataTableHead>
            {headers.map((header) => (
              <DataTableHeaderCell key={header}>{header}</DataTableHeaderCell>
            ))}
          </DataTableHead>
          <DataTableBody>
            {rows.map((row, index) => (
              <DataTableRow key={index}>
                {headers.map((header) => (
                  <DataTableCell key={header}>{row[header]}</DataTableCell>
                ))}
              </DataTableRow>
            ))}
          </DataTableBody>
        </DataTable>
      )}
    </SectionCard>
  );
}
