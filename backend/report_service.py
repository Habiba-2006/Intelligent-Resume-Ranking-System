
from io import BytesIO
from datetime import datetime
from collections import Counter
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    Image,
    KeepTogether,
    PageBreak,
)

from backend.photo_repository import get_candidate_photo
from backend.candidate_repository import get_candidate_details


# ==========================================================
# REPORT THEME
# ==========================================================

PRIMARY = colors.HexColor("#4338CA")
DARK = colors.HexColor("#172554")
TEXT = colors.HexColor("#1E293B")
MUTED = colors.HexColor("#64748B")
LIGHT = colors.HexColor("#F1F5F9")
BORDER = colors.HexColor("#E2E8F0")
GREEN = colors.HexColor("#15803D")
AMBER = colors.HexColor("#92400E")
RED = colors.HexColor("#B91C1C")
WHITE = colors.white

PAGE_WIDTH, PAGE_HEIGHT = A4

MARGIN = 40

# ReportLab's default frame has 6-point internal padding.
CONTENT_WIDTH = PAGE_WIDTH - (MARGIN * 2) - 12

CATEGORIES = [
    ("skills", "Skills"),
    ("experience", "Experience"),
    ("education", "Education"),
    ("projects", "Projects"),
    ("certifications", "Certifications"),
    ("additionalRequirements", "Additional Requirements"),
]


# ==========================================================
# FORMATTING HELPERS
# ==========================================================

def safe_text(value):

    if value is None:
        return "Not available"

    return escape(str(value))


def format_number(value):

    if value is None:
        return "N/A"

    try:
        return f"{float(value):.2f}".rstrip("0").rstrip(".")
    except (TypeError, ValueError):
        return "N/A"


def format_score(value):

    if value is None:
        return "N/A"

    try:

        number = float(value)

        if number < 0:
            return "N/A"

        return f"{format_number(number)}%"

    except (TypeError, ValueError):
        return "N/A"


def format_list(values, empty="None"):

    if not values:
        return empty

    if isinstance(values, str):
        return values

    return ", ".join(str(value) for value in values)


def format_date(value):

    if not value:
        return "Not available"

    try:

        parsed = datetime.fromisoformat(
            str(value).replace("Z", "+00:00")
        )

        return parsed.strftime(
            "%d %B %Y, %I:%M %p %z"
        ).strip()

    except ValueError:
        return str(value)


def format_mode(mode):

    modes = {
        "rule_based": "Fast Mode",
        "ai": "AI Mode",
        "hybrid": "AI-Assisted Mode",
        "ai_assisted": "AI-Assisted Mode",
        "ai_fallback": "Fast Mode (AI fallback)",
        "mixed": "Mixed Processing",
    }

    return modes.get(
        mode,
        str(mode).replace("_", " ").title()
        if mode else "Not available"
    )


def get_metadata(candidate):

    return candidate.get("resumeMetadata") or {}


def requires_review(candidate):

    metadata = get_metadata(candidate)

    return bool(
        not metadata
        or metadata.get("experienceUnknown")
        or metadata.get("originalExperience") is None
        or metadata.get("requiresExperienceVerification")
        or metadata.get("warnings")
    )


def get_experience(candidate):

    metadata = get_metadata(candidate)

    if (
        metadata.get("experienceUnknown")
        or metadata.get("originalExperience") is None
    ):
        return "Unknown - verification required"

    return (
        f"{format_number(metadata['originalExperience'])}"
        " year(s)"
    )


def get_consistency_status(ranking):

    status = ranking.get("rankingConsistent")

    if status is True:
        return "Verified - ranking methods agree"

    if status is False:
        return "Warning - ranking methods disagree"

    return "Not available"


# ==========================================================
# PARAGRAPH STYLES
# ==========================================================

STYLES = {
    "brand": ParagraphStyle(
        "ReportBrand",
        fontName="Helvetica-Bold",
        fontSize=24,
        leading=28,
        textColor=PRIMARY,
        spaceAfter=6,
    ),

    "title": ParagraphStyle(
        "ReportTitle",
        fontName="Helvetica-Bold",
        fontSize=22,
        leading=26,
        textColor=DARK,
        spaceAfter=10,
    ),

    "section": ParagraphStyle(
        "ReportSection",
        fontName="Helvetica-Bold",
        fontSize=14,
        leading=18,
        textColor=DARK,
        spaceBefore=12,
        spaceAfter=8,
        keepWithNext=True,
    ),

    "candidate": ParagraphStyle(
        "ReportCandidate",
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=17,
        textColor=PRIMARY,
        spaceBefore=8,
        spaceAfter=6,
        keepWithNext=True,
    ),

    "body": ParagraphStyle(
        "ReportBody",
        fontName="Helvetica",
        fontSize=10,
        leading=14,
        textColor=TEXT,
        spaceAfter=5,
        splitLongWords=True,
    ),

    "small": ParagraphStyle(
        "ReportSmall",
        fontName="Helvetica",
        fontSize=8.5,
        leading=12,
        textColor=MUTED,
        spaceAfter=4,
        splitLongWords=True,
    ),

    "warning": ParagraphStyle(
        "ReportWarning",
        fontName="Helvetica",
        fontSize=9,
        leading=13,
        textColor=AMBER,
        spaceAfter=5,
        splitLongWords=True,
    ),

    "warning_heading": ParagraphStyle(
        "ReportWarningHeading",
        fontName="Helvetica-Bold",
        fontSize=9,
        leading=13,
        textColor=AMBER,
        spaceBefore=5,
        spaceAfter=5,
        keepWithNext=True,
    ),

    "success": ParagraphStyle(
        "ReportSuccess",
        fontName="Helvetica",
        fontSize=9,
        leading=13,
        textColor=GREEN,
        spaceAfter=5,
    ),

    "error": ParagraphStyle(
        "ReportError",
        fontName="Helvetica-Bold",
        fontSize=9,
        leading=13,
        textColor=RED,
        spaceAfter=5,
    ),

    "table": ParagraphStyle(
        "ReportTable",
        fontName="Helvetica",
        fontSize=9,
        leading=12,
        textColor=TEXT,
        splitLongWords=True,
    ),

    "table_header": ParagraphStyle(
        "ReportTableHeader",
        fontName="Helvetica-Bold",
        fontSize=9,
        leading=12,
        textColor=WHITE,
    ),

    "metric": ParagraphStyle(
        "ReportMetric",
        fontName="Helvetica-Bold",
        fontSize=20,
        leading=24,
        alignment=TA_CENTER,
        textColor=PRIMARY,
    ),

    "metric_label": ParagraphStyle(
        "ReportMetricLabel",
        fontName="Helvetica",
        fontSize=9,
        leading=12,
        alignment=TA_CENTER,
        textColor=MUTED,
    ),
}


def paragraph(value, style="body"):

    return Paragraph(
        safe_text(value),
        STYLES[style]
    )


def labeled_paragraph(label, value, style="body"):

    return Paragraph(
        f"<b>{safe_text(label)}:</b> {safe_text(value)}",
        STYLES[style]
    )


# ==========================================================
# TABLE COMPONENTS
# ==========================================================

def build_table(headers, rows, widths):

    data = [[
        paragraph(header, "table_header")
        for header in headers
    ]]

    for row in rows:

        data.append([
            paragraph(value, "table")
            for value in row
        ])

    table = Table(
        data,
        colWidths=widths,
        repeatRows=1,
        hAlign="LEFT",
        splitInRow=1,
    )

    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),

        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [
            WHITE,
            LIGHT,
        ]),

        ("VALIGN", (0, 0), (-1, -1), "TOP"),

        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),

        ("LINEBELOW", (0, 0), (-1, 0), 0.5, PRIMARY),
        ("LINEBELOW", (0, 1), (-1, -1), 0.4, BORDER),
    ]))

    return table


def build_summary_table(candidates):

    scores = [
        float(candidate["score"])
        for candidate in candidates
        if candidate.get("score") is not None
    ]

    average = (
        sum(scores) / len(scores)
        if scores else None
    )

    highest = max(scores) if scores else None

    review_count = sum(
        requires_review(candidate)
        for candidate in candidates
    )

    values = [
        str(len(candidates)),
        format_score(average),
        format_score(highest),
        str(review_count),
    ]

    labels = [
        "Candidates",
        "Average Score",
        "Highest Score",
        "Needs Review",
    ]

    table = Table(
        [
            [paragraph(value, "metric") for value in values],
            [
                paragraph(label, "metric_label")
                for label in labels
            ],
        ],
        colWidths=[CONTENT_WIDTH / 4] * 4,
        hAlign="LEFT",
    )

    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), LIGHT),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, 0), 10),
        ("BOTTOMPADDING", (0, 1), (-1, 1), 10),
        ("LINEAFTER", (0, 0), (-2, -1), 1, WHITE),
    ]))

    return table


# ==========================================================
# OPTIONAL CANDIDATE PHOTOGRAPH
# ==========================================================

def build_candidate_photo(candidate):

    metadata = get_metadata(candidate)

    if not candidate.get(
        "hasPhoto",
        metadata.get("hasPhoto", False)
    ):
        return None

    candidate_id = candidate.get("id")

    if not candidate_id:
        return None

    stored_photo = get_candidate_photo(candidate_id)

    if not stored_photo:
        return None

    photo_bytes = stored_photo.get("photoBytes")

    if not photo_bytes:
        return None

    width = stored_photo.get("photoWidth") or 1
    height = stored_photo.get("photoHeight") or 1

    scale = min(68 / width, 80 / height)

    photo = Image(
        BytesIO(photo_bytes),
        width=width * scale,
        height=height * scale,
    )

    photo.hAlign = "LEFT"

    return photo


# ==========================================================
# PAGE HEADER AND FOOTER
# ==========================================================

def draw_page_decoration(canvas, document):

    canvas.saveState()

    canvas.setFillColor(PRIMARY)

    canvas.rect(
        0,
        PAGE_HEIGHT - 7,
        PAGE_WIDTH,
        7,
        fill=1,
        stroke=0,
    )

    canvas.setStrokeColor(BORDER)

    canvas.line(
        MARGIN + 6,
        34,
        PAGE_WIDTH - MARGIN - 6,
        34,
    )

    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(MUTED)

    canvas.drawString(
        MARGIN + 6,
        21,
        "ResumeRank | Confidential recruitment report"
    )

    canvas.drawRightString(
        PAGE_WIDTH - MARGIN - 6,
        21,
        f"Page {document.page}"
    )

    canvas.restoreState()


# ==========================================================
# JOB REQUIREMENTS AND SCORING WEIGHTS
# ==========================================================

def add_job_requirements(story, session):

    job = session.get("jobRequirements") or {}

    weights = job.get("weights") or {}

    experience = job.get("requiredExperience")

    requirements = [
        (
            "Skills",
            format_list(
                job.get("requiredSkills"),
                "Not specified"
            ),
            format_score(weights.get("skills")),
        ),

        (
            "Experience",
            f"{format_number(experience)} year(s)"
            if experience is not None and experience > 0
            else "Not required",
            format_score(weights.get("experience")),
        ),

        (
            "Education",
            job.get("requiredEducation") or "Not specified",
            format_score(weights.get("education")),
        ),

        (
            "Projects",
            format_list(job.get("preferredProjects")),
            format_score(weights.get("projects")),
        ),

        (
            "Certifications",
            format_list(job.get("preferredCertifications")),
            format_score(weights.get("certifications")),
        ),

        (
            "Additional Requirements",
            format_list(job.get("additionalRequirements")),
            format_score(weights.get("additionalRequirements")),
        ),
    ]

    story.append(paragraph(
        "Job Requirements and Scoring Weights",
        "section",
    ))

    story.append(build_table(
        [
            "Category",
            "Requirement",
            "Weight",
        ],
        requirements,
        [
            130,
            CONTENT_WIDTH - 200,
            70,
        ],
    ))

    story.append(Spacer(1, 6))

    story.append(paragraph(
        "Only applicable evaluation categories contribute "
        "to the final score. Applicable weights are "
        "normalized by the ranking system.",
        "small",
    ))


# ==========================================================
# RANKING TABLE
# ==========================================================

def add_ranking_table(story, candidates, heading):

    story.append(paragraph(heading, "section"))

    if not candidates:

        story.append(paragraph(
            "No candidates available."
        ))

        return

    rows = []

    for candidate in candidates:

        analysis = candidate.get("skillAnalysis") or {}

        matched = analysis.get("matchedCount")
        required = analysis.get("requiredCount")

        skill_match = (
            f"{matched}/{required}"
            if matched is not None
            and required is not None
            else "N/A"
        )

        rows.append([
            candidate.get("rank", "N/A"),
            candidate.get("name", "Unknown"),
            format_score(candidate.get("score")),
            skill_match,
            (
                "Review required"
                if requires_review(candidate)
                else "No flagged issues"
            ),
        ])

    story.append(build_table(
        [
            "Rank",
            "Candidate",
            "Score",
            "Skills",
            "Review Status",
        ],
        rows,
        [
            42,
            CONTENT_WIDTH - 252,
            60,
            55,
            95,
        ],
    ))


# ==========================================================
# EXTRACTED CANDIDATE QUALIFICATIONS
# ==========================================================

def load_candidate_profile(candidate):

    candidate_id = candidate.get("id")

    if not candidate_id:
        return None

    return get_candidate_details(candidate_id)


def build_qualification_details(profile):

    if not profile:

        return [
            paragraph(
                "Additional candidate profile information "
                "is unavailable.",
                "warning",
            )
        ]

    details = [
        labeled_paragraph(
            "Extracted Education",
            profile.get("education") or "Not specified",
        ),

        labeled_paragraph(
            "Extracted Skills",
            format_list(profile.get("skills")),
        ),

        labeled_paragraph(
            "Projects",
            format_list(profile.get("projects")),
        ),

        labeled_paragraph(
            "Certifications",
            format_list(profile.get("certifications")),
        ),

        labeled_paragraph(
            "Additional Qualifications",
            format_list(
                profile.get("additionalQualifications")
            ),
        ),
    ]

    return details


# ==========================================================
# INDIVIDUAL CANDIDATE EVALUATIONS
# ==========================================================

def add_candidate_details(
    story,
    candidates,
    include_photos=False,
):

    if not candidates:
        return

    story.append(PageBreak())

    story.append(paragraph(
        "Detailed Candidate Evaluations",
        "title",
    ))

    for candidate in candidates:

        candidate_story = []

        metadata = get_metadata(candidate)

        analysis = candidate.get("skillAnalysis") or {}

        breakdown = candidate.get("breakdown") or {}

        profile = load_candidate_profile(candidate)

        name = candidate.get("name", "Unknown Candidate")

        rank = candidate.get("rank", "N/A")

        score = format_score(candidate.get("score"))

        heading = paragraph(
            f"Rank #{rank} - {name} | Score: {score}",
            "candidate",
        )

        candidate_story.append(heading)

        information = [
            labeled_paragraph(
                "Candidate ID",
                candidate.get("id"),
                "small",
            ),

            labeled_paragraph(
                "Resume",
                metadata.get("filename"),
                "small",
            ),

            labeled_paragraph(
                "Reported Experience",
                get_experience(candidate),
            ),

            labeled_paragraph(
                "Review Status",
                "Review required"
                if requires_review(candidate)
                else "No flagged issues",
            ),
        ]

        photo = (
            build_candidate_photo(candidate)
            if include_photos else None
        )

        if photo is not None:

            identity_table = Table(
                [[
                    information,
                    [
                        photo,
                        paragraph(
                            "Unverified resume image",
                            "small",
                        ),
                    ],
                ]],
                colWidths=[
                    CONTENT_WIDTH - 105,
                    105,
                ],
                hAlign="LEFT",
            )

            identity_table.setStyle(TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
            ]))

            candidate_story.append(identity_table)

        else:

            candidate_story.extend(information)

        candidate_story.extend(
            build_qualification_details(profile)
        )

        candidate_story.append(Spacer(1, 5))

        rows = [
            (
                label,
                format_score(breakdown.get(key))
            )
            for key, label in CATEGORIES
        ]

        candidate_story.append(build_table(
            ["Qualification Category", "Score"],
            rows,
            [CONTENT_WIDTH - 100, 100],
        ))

        candidate_story.append(Spacer(1, 6))

        candidate_story.append(labeled_paragraph(
            "Matched Skills",
            format_list(
                analysis.get("matchedSkills"),
                "None"
            ),
        ))

        candidate_story.append(labeled_paragraph(
            "Missing Skills",
            format_list(
                analysis.get("missingSkills"),
                "None"
            ),
        ))

        warnings = metadata.get("warnings") or []

        if warnings:

            candidate_story.append(paragraph(
                "Verification Warnings",
                "warning_heading",
            ))

            for warning in warnings:

                candidate_story.append(paragraph(
                    f"- {warning}",
                    "warning",
                ))

        elif not metadata:

            candidate_story.append(paragraph(
                "Verification metadata is unavailable.",
                "warning",
            ))

        if (
            metadata.get("experienceUnknown")
            or metadata.get("requiresExperienceVerification")
        ):

            candidate_story.append(paragraph(
                "Experience requires recruiter verification.",
                "warning",
            ))

        candidate_story.append(Spacer(1, 12))

        # Keep the entire evaluation together when it fits.
        # Longer evaluations can flow across multiple pages.

        story.append(KeepTogether(candidate_story))


# ==========================================================
# MAIN PDF GENERATOR
# ==========================================================

def generate_pdf_report(
    session: dict,
    include_photos: bool = False,
) -> bytes:

    ranking = session.get("ranking") or {}

    candidates = ranking.get("fullRanking") or []

    top_candidates = ranking.get("topCandidates") or []

    session_id = session.get("sessionId", "Unknown")

    job_title = session.get(
        "jobTitle",
        "Untitled Position",
    )

    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=MARGIN,
        leftMargin=MARGIN,
        topMargin=42,
        bottomMargin=48,
        title=f"ResumeRank - {job_title}",
        author="ResumeRank",
        subject="Candidate Evaluation Report",
    )

    story = []

    # ------------------------------------------------------
    # REPORT HEADING
    # ------------------------------------------------------

    story.append(paragraph("ResumeRank", "brand"))

    story.append(paragraph(
        "Candidate Evaluation Report",
        "title",
    ))

    story.append(labeled_paragraph(
        "Position",
        job_title,
    ))

    story.append(labeled_paragraph(
        "Ranking Session",
        session_id,
        "small",
    ))

    story.append(labeled_paragraph(
        "Evaluation Date",
        format_date(session.get("createdAt")),
        "small",
    ))

    story.append(labeled_paragraph(
        "Processing Mode",
        format_mode(session.get("processingMode")),
        "small",
    ))

    story.append(labeled_paragraph(
        "Report Generated",
        datetime.now().astimezone().strftime(
            "%d %B %Y, %I:%M %p %z"
        ),
        "small",
    ))

    story.append(Spacer(1, 10))

    # ------------------------------------------------------
    # SUMMARY STATISTICS
    # ------------------------------------------------------

    story.append(build_summary_table(candidates))

    story.append(Spacer(1, 8))

    story.append(labeled_paragraph(
        "Top Candidates Selected",
        len(top_candidates),
    ))

    consistency = ranking.get("rankingConsistent")

    consistency_style = (
        "success" if consistency is True
        else "error" if consistency is False
        else "small"
    )

    story.append(labeled_paragraph(
        "Ranking Consistency",
        get_consistency_status(ranking),
        consistency_style,
    ))

    if session.get("rankingProvisional"):

        story.append(paragraph(
            "PROVISIONAL RANKING: Some candidate "
            "qualifications require verification before "
            "the results can be treated as final.",
            "warning",
        ))

    ai_summary = session.get("aiSummary") or {}

    fallback_count = (
        ai_summary.get("fallbackResumes") or 0
    )

    if fallback_count:

        story.append(paragraph(
            f"AI processing was unavailable for "
            f"{fallback_count} resume(s). "
            "Fallback processing was used.",
            "warning",
        ))

    # ------------------------------------------------------
    # JOB REQUIREMENTS
    # ------------------------------------------------------

    add_job_requirements(story, session)

    # ------------------------------------------------------
    # RANKING OVERVIEW
    # ------------------------------------------------------

    full_ids = [
        candidate.get("id")
        for candidate in candidates
    ]

    top_ids = [
        candidate.get("id")
        for candidate in top_candidates
    ]

    all_candidates_selected = (
        bool(candidates)
        and full_ids == top_ids
    )

    if all_candidates_selected:

        add_ranking_table(
            story,
            candidates,
            "Candidate Ranking - All Selected",
        )

    else:

        add_ranking_table(
            story,
            top_candidates,
            "Top Candidates",
        )

        add_ranking_table(
            story,
            candidates,
            "Complete Candidate Ranking",
        )

    # ------------------------------------------------------
    # TIED RANK EXPLANATION
    # ------------------------------------------------------

    rank_counts = Counter(
        candidate.get("rank")
        for candidate in candidates
        if candidate.get("rank") is not None
    )

    if any(
        count > 1
        for count in rank_counts.values()
    ):

        story.append(paragraph(
            "Candidates with equal final scores share "
            "the same rank. The system uses dense ranking. "
            "A Top K limit may exclude other candidates "
            "with an equal score.",
            "small",
        ))

    # ------------------------------------------------------
    # DETAILED EVALUATIONS
    # ------------------------------------------------------

    add_candidate_details(
        story,
        candidates,
        include_photos,
    )

    # ------------------------------------------------------
    # FINAL EVALUATION NOTES
    # ------------------------------------------------------

    story.append(paragraph(
        "Important Evaluation Notes",
        "section",
    ))

    notes = [
        "N/A indicates a category that was not scored "
        "or for which a score is unavailable.",

        "Candidate information is extracted from "
        "submitted resumes and is not independently verified.",

        "Additional profile details reflect the stored "
        "candidate record at the time of report generation.",

        "Photographs, when included, are unverified "
        "resume images and do not influence candidate scores.",

        "Ranking consistency indicates agreement between "
        "ranking methods, not independent verification "
        "of candidate qualifications.",

        "Ranking results support recruitment decisions "
        "and should not replace human review.",

        "This report contains confidential candidate "
        "information and should be handled responsibly.",
    ]

    for note in notes:

        story.append(paragraph(
            f"- {note}",
            "small",
        ))

    document.build(
        story,
        onFirstPage=draw_page_decoration,
        onLaterPages=draw_page_decoration,
    )

    pdf_bytes = buffer.getvalue()

    buffer.close()

    return pdf_bytes
