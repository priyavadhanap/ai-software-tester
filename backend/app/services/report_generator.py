import io
import logging
from datetime import datetime
from typing import Any, Dict, List, Optional

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.schemas.analysis import AnalysisResponse
from app.services.ai_engine import AIEngineService

logger = logging.getLogger(__name__)

SEVERITY_COLORS = {
    "Critical": colors.HexColor("#e11d48"),
    "High": colors.HexColor("#f97316"),
    "Medium": colors.HexColor("#f59e0b"),
    "Low": colors.HexColor("#3b82f6"),
    "Info": colors.HexColor("#64748b"),
}


class ReportGeneratorService:
    """Generates a professional, multi-section PDF report summarizing a
    project's static-analysis findings, AI-authored explanations and fixes,
    and an aggregate risk score. Built with ReportLab so it has no external
    system dependencies (no headless browser / wkhtmltopdf required).
    """

    def __init__(self):
        self.ai_engine = AIEngineService()
        self.styles = getSampleStyleSheet()
        self._register_custom_styles()

    def _register_custom_styles(self):
        self.styles.add(
            ParagraphStyle(
                name="ReportTitle",
                fontSize=24,
                leading=30,
                alignment=TA_CENTER,
                textColor=colors.HexColor("#0f172a"),
                spaceAfter=6,
            )
        )
        self.styles.add(
            ParagraphStyle(
                name="ReportSubtitle",
                fontSize=12,
                leading=16,
                alignment=TA_CENTER,
                textColor=colors.HexColor("#475569"),
                spaceAfter=24,
            )
        )
        self.styles.add(
            ParagraphStyle(
                name="SectionHeading",
                fontSize=15,
                leading=20,
                spaceBefore=18,
                spaceAfter=10,
                textColor=colors.HexColor("#1d4ed8"),
            )
        )
        self.styles.add(
            ParagraphStyle(
                name="SubHeading",
                fontSize=11,
                leading=15,
                spaceBefore=10,
                spaceAfter=6,
                textColor=colors.HexColor("#0f172a"),
            )
        )
        self.styles.add(
            ParagraphStyle(
                name="BodyTextTight",
                fontSize=9.5,
                leading=13,
                alignment=TA_LEFT,
                textColor=colors.HexColor("#1e293b"),
            )
        )
        self.styles.add(
            ParagraphStyle(
                name="CodeBlock",
                fontName="Courier",
                fontSize=8,
                leading=10.5,
                backColor=colors.HexColor("#0f172a"),
                textColor=colors.HexColor("#e2e8f0"),
                borderPadding=6,
            )
        )

    # ------------------------------------------------------------------ #
    # Public entry point
    # ------------------------------------------------------------------ #

    async def generate_pdf_report(
        self,
        project_summary: Dict[str, Any],
        analysis: Optional[AnalysisResponse],
        include_ai_content: bool = True,
        max_ai_items: int = 5,
    ) -> bytes:
        """Builds the complete PDF report and returns the raw PDF bytes."""
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            topMargin=1.8 * cm,
            bottomMargin=1.8 * cm,
            leftMargin=1.8 * cm,
            rightMargin=1.8 * cm,
            title=f"AI Software Tester Report - {project_summary.get('name', 'Project')}",
        )

        vulnerabilities = list(analysis.vulnerabilities) if analysis else []
        stats = analysis.statistics if (analysis and analysis.statistics) else None
        risk_score = self._compute_overall_risk_score(vulnerabilities)

        story: List[Any] = []
        story += self._build_cover(project_summary, risk_score)
        story.append(PageBreak())
        story += self._build_executive_summary(project_summary, stats, vulnerabilities, risk_score)
        story += self._build_project_summary_section(project_summary)
        story += self._build_severity_statistics_section(stats, vulnerabilities)
        story.append(PageBreak())
        story += self._build_bug_summary_section(vulnerabilities)

        if include_ai_content and vulnerabilities:
            story.append(PageBreak())
            story += await self._build_ai_explanation_section(vulnerabilities, max_ai_items)

        doc.build(story)
        return buffer.getvalue()

    # ------------------------------------------------------------------ #
    # Section builders
    # ------------------------------------------------------------------ #

    def _build_cover(self, project_summary: Dict[str, Any], risk_score: int) -> List[Any]:
        elements: List[Any] = [Spacer(1, 4 * cm)]
        elements.append(Paragraph("AI Software Tester Platform", self.styles["ReportTitle"]))
        elements.append(Paragraph("Automated Code Quality &amp; Security Report", self.styles["ReportSubtitle"]))
        elements.append(Spacer(1, 1 * cm))

        elements.append(
            Paragraph(f"<b>Project:</b> {project_summary.get('name', 'Unknown Project')}", self.styles["BodyTextTight"])
        )
        elements.append(
            Paragraph(
                f"<b>Primary Language:</b> {str(project_summary.get('primary_language', 'unknown')).title()}",
                self.styles["BodyTextTight"],
            )
        )
        elements.append(
            Paragraph(
                f"<b>Generated:</b> {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}",
                self.styles["BodyTextTight"],
            )
        )
        elements.append(Spacer(1, 1 * cm))

        risk_color = self._risk_color(risk_score)
        elements.append(
            Paragraph(
                f'<para alignment="center"><font size="42" color="{risk_color}"><b>{risk_score}</b></font>'
                f'<font size="14" color="#475569">/100</font></para>',
                self.styles["ReportSubtitle"],
            )
        )
        elements.append(
            Paragraph(
                f'<para alignment="center"><b>Overall Risk Score — {self._risk_label(risk_score)}</b></para>',
                self.styles["BodyTextTight"],
            )
        )
        return elements

    def _build_executive_summary(
        self,
        project_summary: Dict[str, Any],
        stats,
        vulnerabilities: list,
        risk_score: int,
    ) -> List[Any]:
        elements: List[Any] = [Paragraph("Executive Summary", self.styles["SectionHeading"])]

        total_bugs = stats.total_bugs if stats else len(vulnerabilities)
        critical = stats.critical_bugs if stats else sum(1 for v in vulnerabilities if v.severity == "Critical")
        high = stats.high_bugs if stats else sum(1 for v in vulnerabilities if v.severity == "High")

        if stats and stats.status == "failed":
            summary_text = (
                f"The most recent static analysis scan for <b>{project_summary.get('name', 'this project')}</b> "
                f"did not complete successfully: {stats.error_message or 'an unknown scanner error occurred'}. "
                "The sections below reflect the project's structural summary only; re-run the security scan "
                "to populate vulnerability findings."
            )
        elif total_bugs == 0:
            summary_text = (
                f"The static analysis scan for <b>{project_summary.get('name', 'this project')}</b> "
                f"completed with <b>no issues detected</b> across "
                f"{project_summary.get('metrics', {}).get('total_files', 'N/A')} scanned files. "
                "The codebase shows no outstanding Semgrep findings at this time, resulting in a low overall risk score."
            )
        else:
            summary_text = (
                f"The static analysis scan for <b>{project_summary.get('name', 'this project')}</b> identified "
                f"<b>{total_bugs}</b> issue(s) across the codebase, including <b>{critical}</b> critical and "
                f"<b>{high}</b> high-severity finding(s). The platform's AI engine (Google Gemini) generated "
                "targeted explanations and remediation suggestions for the highest-risk issues, detailed later "
                f"in this report. The computed overall risk score is <b>{risk_score}/100</b> "
                f"({self._risk_label(risk_score).lower()}), reflecting the combined severity and detection "
                "confidence of all findings. Addressing the critical and high-severity items first is recommended "
                "to reduce the project's exposure."
            )

        elements.append(Paragraph(summary_text, self.styles["BodyTextTight"]))
        elements.append(Spacer(1, 0.4 * cm))
        return elements

    def _build_project_summary_section(self, project_summary: Dict[str, Any]) -> List[Any]:
        elements: List[Any] = [Paragraph("Project Summary", self.styles["SectionHeading"])]

        metrics = project_summary.get("metrics", {}) or {}
        metrics_get = metrics.get if isinstance(metrics, dict) else lambda k, d=None: getattr(metrics, k, d)

        info_rows = [
            ["Project Name", project_summary.get("name", "N/A")],
            ["Primary Language", str(project_summary.get("primary_language", "unknown")).title()],
            ["Framework", project_summary.get("framework") or "Not detected"],
            ["Package Manager", project_summary.get("package_manager") or "Not detected"],
            ["Project Type", project_summary.get("project_type") or "Application"],
        ]
        elements.append(self._kv_table(info_rows))
        elements.append(Spacer(1, 0.3 * cm))

        metric_rows = [
            ["Total Files", str(metrics_get("total_files", 0))],
            ["Total Folders", str(metrics_get("total_folders", 0))],
            ["Lines of Code", str(metrics_get("lines_of_code", 0))],
            ["Classes", str(metrics_get("classes", 0))],
            ["Functions / Methods", str(metrics_get("functions", 0) + metrics_get("methods", 0))],
            ["Interfaces", str(metrics_get("interfaces", 0))],
            ["Imports", str(metrics_get("imports", 0))],
            ["Dependencies", str(metrics_get("dependencies", 0))],
        ]
        elements.append(Paragraph("Codebase Metrics", self.styles["SubHeading"]))
        elements.append(self._kv_table(metric_rows))
        return elements

    def _build_severity_statistics_section(self, stats, vulnerabilities: list) -> List[Any]:
        elements: List[Any] = [Paragraph("Severity Statistics", self.styles["SectionHeading"])]

        if not stats:
            elements.append(
                Paragraph(
                    "No security scan has been run for this project yet. Run a scan to populate severity statistics.",
                    self.styles["BodyTextTight"],
                )
            )
            return elements

        header = ["Severity", "Count"]
        rows = [
            ["Critical", stats.critical_bugs],
            ["High", stats.high_bugs],
            ["Medium", stats.medium_bugs],
            ["Low / Info", stats.low_bugs],
            ["Total", stats.total_bugs],
        ]
        table_data = [header] + [[label, str(count)] for label, count in rows]
        table = Table(table_data, colWidths=[8 * cm, 4 * cm])
        table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e293b")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -2), [colors.white, colors.HexColor("#f1f5f9")]),
                    ("TOPPADDING", (0, 0), (-1, -1), 5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        elements.append(table)
        elements.append(Spacer(1, 0.3 * cm))
        elements.append(
            Paragraph(
                f"<b>Scan status:</b> {stats.status.title()} &nbsp;|&nbsp; "
                f"<b>Files scanned:</b> {stats.files_scanned} &nbsp;|&nbsp; "
                f"<b>Scan time:</b> {stats.scan_time_seconds:.2f}s &nbsp;|&nbsp; "
                f"<b>Languages:</b> {', '.join(stats.languages_scanned) or 'N/A'}",
                self.styles["BodyTextTight"],
            )
        )
        return elements

    def _build_bug_summary_section(self, vulnerabilities: list) -> List[Any]:
        elements: List[Any] = [Paragraph("Bug Summary", self.styles["SectionHeading"])]

        if not vulnerabilities:
            elements.append(
                Paragraph("No vulnerabilities were reported by the most recent scan.", self.styles["BodyTextTight"])
            )
            return elements

        header = ["Severity", "Rule / Bug", "File : Line", "Description"]
        table_data = [header]
        # Sort highest risk first, cap the table at 40 rows to keep the PDF a sane size.
        sorted_vulns = sorted(vulnerabilities, key=lambda v: v.risk_score, reverse=True)[:40]
        for v in sorted_vulns:
            description = (v.description or "").strip().replace("\n", " ")
            if len(description) > 140:
                description = description[:137] + "..."
            table_data.append(
                [
                    Paragraph(v.severity, self.styles["BodyTextTight"]),
                    Paragraph(f"<b>{v.bug_name}</b><br/><font size='7' color='#64748b'>{v.rule_id}</font>", self.styles["BodyTextTight"]),
                    Paragraph(f"{v.file_name}:{v.line_number}", self.styles["BodyTextTight"]),
                    Paragraph(description, self.styles["BodyTextTight"]),
                ]
            )

        table = Table(table_data, colWidths=[2.1 * cm, 5.2 * cm, 3.2 * cm, 6.5 * cm], repeatRows=1)
        style_cmds = [
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e293b")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8.5),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ]
        for row_idx, v in enumerate(sorted_vulns, start=1):
            sev_color = SEVERITY_COLORS.get(v.severity, colors.HexColor("#64748b"))
            style_cmds.append(("TEXTCOLOR", (0, row_idx), (0, row_idx), sev_color))
            style_cmds.append(("FONTNAME", (0, row_idx), (0, row_idx), "Helvetica-Bold"))
        table.setStyle(TableStyle(style_cmds))
        elements.append(table)

        if len(vulnerabilities) > 40:
            elements.append(Spacer(1, 0.2 * cm))
            elements.append(
                Paragraph(
                    f"Showing the top 40 of {len(vulnerabilities)} findings, ranked by risk score.",
                    self.styles["BodyTextTight"],
                )
            )
        return elements

    async def _build_ai_explanation_section(self, vulnerabilities: list, max_items: int) -> List[Any]:
        elements: List[Any] = [Paragraph("AI Explanation &amp; Suggested Fixes", self.styles["SectionHeading"])]
        elements.append(
            Paragraph(
                "The following remediation guidance was synthesized by Google Gemini for the "
                f"highest-risk findings (top {min(max_items, len(vulnerabilities))} by risk score).",
                self.styles["BodyTextTight"],
            )
        )
        elements.append(Spacer(1, 0.2 * cm))

        top_vulns = sorted(vulnerabilities, key=lambda v: v.risk_score, reverse=True)[:max_items]

        for idx, v in enumerate(top_vulns, start=1):
            elements.append(
                Paragraph(
                    f"{idx}. {v.bug_name} — {v.file_name}:{v.line_number} ({v.severity}, risk {v.risk_score}/100)",
                    self.styles["SubHeading"],
                )
            )
            try:
                fix = await self.ai_engine.generate_vulnerability_fix(
                    vulnerability_details=v.model_dump(),
                    code_snippet=v.code_snippet or "",
                )
                elements.append(Paragraph(f"<b>Explanation:</b> {fix.get('explanation', 'N/A')}", self.styles["BodyTextTight"]))
                if fix.get("diff_summary"):
                    elements.append(
                        Paragraph(f"<b>Summary of change:</b> {fix['diff_summary']}", self.styles["BodyTextTight"])
                    )
                if fix.get("fixed_code"):
                    code_text = fix["fixed_code"][:1500].replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                    elements.append(Spacer(1, 0.15 * cm))
                    elements.append(Paragraph(code_text.replace("\n", "<br/>"), self.styles["CodeBlock"]))
            except Exception as e:
                logger.warning(f"AI fix generation skipped for vulnerability {v.id}: {e}")
                elements.append(
                    Paragraph(
                        "<i>AI explanation unavailable for this finding (Gemini API key not configured or the "
                        "request failed). Configure GEMINI_API_KEY in the backend .env file to enable this "
                        "section.</i>",
                        self.styles["BodyTextTight"],
                    )
                )
            elements.append(Spacer(1, 0.3 * cm))

        return elements

    # ------------------------------------------------------------------ #
    # Helpers
    # ------------------------------------------------------------------ #

    def _kv_table(self, rows: List[List[str]]) -> Table:
        table = Table(rows, colWidths=[5 * cm, 10 * cm])
        table.setStyle(
            TableStyle(
                [
                    ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 9.5),
                    ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#334155")),
                    ("TEXTCOLOR", (1, 0), (1, -1), colors.HexColor("#0f172a")),
                    ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#e2e8f0")),
                    ("TOPPADDING", (0, 0), (-1, -1), 5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                    ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ]
            )
        )
        return table

    def _compute_overall_risk_score(self, vulnerabilities: list) -> int:
        """Aggregate risk score (0-100): the average of individual finding
        risk scores, nudged upward when critical findings are present so a
        single critical issue can't be diluted away by many low-risk ones."""
        if not vulnerabilities:
            return 0
        avg = sum(v.risk_score for v in vulnerabilities) / len(vulnerabilities)
        critical_count = sum(1 for v in vulnerabilities if v.severity == "Critical")
        bump = min(20, critical_count * 5)
        return max(0, min(100, round(avg + bump)))

    def _risk_label(self, score: int) -> str:
        if score >= 75:
            return "Critical Risk"
        if score >= 50:
            return "High Risk"
        if score >= 25:
            return "Moderate Risk"
        if score > 0:
            return "Low Risk"
        return "Minimal Risk"

    def _risk_color(self, score: int) -> str:
        if score >= 75:
            return "#e11d48"
        if score >= 50:
            return "#f97316"
        if score >= 25:
            return "#f59e0b"
        return "#22c55e"
