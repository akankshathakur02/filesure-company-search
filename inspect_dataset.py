"""Comprehensive read-only inspection script for 'companies 600 csv.csv' (Phase 0).

Does NOT modify, rename, overwrite, or reformat the original CSV file.
Uses only Python standard library modules.
"""

from __future__ import annotations

import csv
import datetime
import difflib
import hashlib
import io
import json
import os
import re
import statistics
from collections import Counter, defaultdict
from decimal import Decimal, InvalidOperation
from pathlib import Path

CSV_PATH = Path("companies 600 csv.csv")
EXPECTED_COLUMNS = [
    "company_number",
    "name",
    "old_name",
    "state",
    "incorporated",
    "status",
    "paid_up_capital_inr",
]
EXPECTED_RECORD_COUNT = 600
INSPECTION_DATE = datetime.date(2026, 12, 26)

PLACEHOLDER_TOKENS = {
    "null",
    "none",
    "na",
    "n/a",
    "nan",
    "nil",
    "missing",
    "unknown",
    "tbd",
    "-",
    "--",
    "---",
    "?",
    ".",
    "not available",
    "not applicable",
    "blank",
    "empty",
}

INDIAN_STATES_AND_UTS = {
    "Andhra Pradesh",
    "Arunachal Pradesh",
    "Assam",
    "Bihar",
    "Chhattisgarh",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Madhya Pradesh",
    "Maharashtra",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Sikkim",
    "Tamil Nadu",
    "Telangana",
    "Tripura",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",
    "Andaman and Nicobar Islands",
    "Chandigarh",
    "Dadra and Nagar Haveli and Daman and Diu",
    "Delhi",
    "Jammu and Kashmir",
    "Ladakh",
    "Lakshadweep",
    "Puducherry",
}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest().upper()


def detect_encoding_and_eol(raw: bytes) -> dict:
    has_utf8_bom = raw.startswith(b"\xef\xbb\xbf")
    has_utf16_le = raw.startswith(b"\xff\xfe")
    has_utf16_be = raw.startswith(b"\xfe\xff")

    utf8_valid = False
    utf8_error = None
    try:
        raw.decode("utf-8")
        utf8_valid = True
    except UnicodeDecodeError as e:
        utf8_error = str(e)

    ascii_only = all(b < 128 for b in raw)

    crlf_count = raw.count(b"\r\n")
    lf_only_count = raw.replace(b"\r\n", b"").count(b"\n")
    cr_only_count = raw.replace(b"\r\n", b"").count(b"\r")
    ends_with_newline = raw.endswith((b"\n", b"\r"))

    non_ascii_positions = []
    if utf8_valid:
        text = raw.decode("utf-8-sig" if has_utf8_bom else "utf-8")
        for idx, ch in enumerate(text):
            if ord(ch) >= 128:
                line_no = text.count("\n", 0, idx) + 1
                non_ascii_positions.append(
                    {"line": line_no, "char": ch, "codepoint": f"U+{ord(ch):04X}"}
                )
    else:
        text = raw.decode("latin-1")

    control_chars = []
    for idx, ch in enumerate(text):
        o = ord(ch)
        if o < 32 and ch not in ("\n", "\r", "\t"):
            line_no = text.count("\n", 0, idx) + 1
            control_chars.append({"line": line_no, "codepoint": f"U+{o:04X}"})
        elif ch == "\t":
            line_no = text.count("\n", 0, idx) + 1
            control_chars.append({"line": line_no, "codepoint": "TAB (U+0009)"})

    return {
        "has_utf8_bom": has_utf8_bom,
        "has_utf16_le": has_utf16_le,
        "has_utf16_be": has_utf16_be,
        "utf8_valid": utf8_valid,
        "utf8_error": utf8_error,
        "ascii_only": ascii_only,
        "crlf_count": crlf_count,
        "lf_only_count": lf_only_count,
        "cr_only_count": cr_only_count,
        "ends_with_newline": ends_with_newline,
        "non_ascii_count": len(non_ascii_positions),
        "non_ascii_examples": non_ascii_positions[:30],
        "control_char_count": len(control_chars),
        "control_char_examples": control_chars[:30],
        "text": text,
    }


def is_placeholder(val: str) -> bool:
    return val.strip().lower() in PLACEHOLDER_TOKENS


def classify_suffix(name: str) -> str:
    s = name.strip()
    if not s:
        return "<EMPTY>"
    patterns = [
        ("Private Limited", r"\bPrivate Limited\.?$"),
        ("Pvt. Ltd.", r"\bPvt\.?\s+Ltd\.?$"),
        ("Pvt Limited", r"\bPvt\.?\s+Limited\.?$"),
        ("Private Ltd.", r"\bPrivate\s+Ltd\.?$"),
        ("LLP", r"\bLLP\.?$"),
        ("Limited Liability Partnership", r"\bLimited Liability Partnership\.?$"),
        ("OPC Private Limited", r"\b\(OPC\)\s+Private\s+Limited\.?$"),
        ("Public Limited", r"\bPublic\s+Limited\.?$"),
        ("Limited", r"\bLimited\.?$"),
        ("Ltd.", r"\bLtd\.?$"),
        ("Inc.", r"\bInc\.?$"),
        ("Corp.", r"\bCorp\.?$"),
        ("Foundation", r"\bFoundation\.?$"),
        ("Associates", r"\bAssociates\.?$"),
        ("Enterprises", r"\bEnterprises\.?$"),
        ("Industries", r"\bIndustries\.?$"),
        ("Group", r"\bGroup\.?$"),
        ("Holdings", r"\bHoldings\.?$"),
        ("Solutions", r"\bSolutions\.?$"),
        ("Services", r"\bServices\.?$"),
        ("Systems", r"\bSystems\.?$"),
        ("Technologies", r"\bTechnologies\.?$"),
        ("Exports", r"\bExports\.?$"),
        ("Trading", r"\bTrading\.?$"),
        ("India", r"\bIndia\.?$"),
    ]
    for label, pat in patterns:
        if re.search(pat, s, re.IGNORECASE):
            # Preserve exact ending casing for Private Limited / Pvt Ltd etc.
            m = re.search(pat, s, re.IGNORECASE)
            return f"{label} (exact: '{m.group(0)}')"
    tokens = s.split()
    return f"OTHER (last word: '{tokens[-1]}')"


def date_pattern(val: str) -> str:
    s = val
    if s == "":
        return "<EMPTY>"
    # Replace digits with D, letters with A, preserve punctuation & spaces
    out = []
    for ch in s:
        if ch.isdigit():
            out.append("D")
        elif ch.isalpha():
            out.append("A")
        elif ch == " ":
            out.append("_")
        else:
            out.append(ch)
    return "".join(out)


def number_pattern(val: str) -> str:
    if val == "":
        return "<EMPTY>"
    if re.fullmatch(r"\d+", val):
        return "INTEGER_DIGITS"
    if re.fullmatch(r"-\d+", val):
        return "NEGATIVE_INTEGER"
    if re.fullmatch(r"\+\d+", val):
        return "PLUS_INTEGER"
    if re.fullmatch(r"\d+\.\d+", val):
        return "DECIMAL"
    if re.fullmatch(r"-\d+\.\d+", val):
        return "NEGATIVE_DECIMAL"
    if re.fullmatch(r"\s*\d+\s*", val):
        return "WHITESPACE_PADDED_INT"
    if "," in val:
        return "CONTAINS_COMMA"
    if any(sym in val for sym in ("₹", "$", "INR", "Rs", "rs")):
        return "CONTAINS_CURRENCY"
    if re.search(r"[eE][+-]?\d+", val):
        return "SCIENTIFIC_NOTATION"
    return "OTHER"


def main() -> None:
    assert CSV_PATH.exists(), f"Missing {CSV_PATH}"
    stat = CSV_PATH.stat()
    raw = CSV_PATH.read_bytes()
    file_hash = sha256_file(CSV_PATH)
    enc = detect_encoding_and_eol(raw)
    text = enc.pop("text")

    # Sniff dialect
    sample = text[:8192]
    try:
        sniffed = csv.Sniffer().sniff(sample, delimiters=",;\t|")
        sniff_info = {
            "delimiter": repr(sniffed.delimiter),
            "quotechar": repr(sniffed.quotechar),
            "escapechar": repr(sniffed.escapechar),
            "doublequote": sniffed.doublequote,
            "lineterminator": repr(sniffed.lineterminator),
        }
        has_header_sniff = csv.Sniffer().has_header(sample)
    except csv.Error as e:
        sniff_info = {"error": str(e)}
        has_header_sniff = None

    # Physical lines
    physical_lines = text.splitlines()
    raw_blank_lines = [i + 1 for i, ln in enumerate(physical_lines) if ln.strip() == ""]

    # Check raw delimiter counts per physical line (naive, to spot unquoted commas vs quoted)
    physical_comma_counts = Counter(ln.count(",") for ln in physical_lines)
    lines_with_quotes = [i + 1 for i, ln in enumerate(physical_lines) if '"' in ln]
    lines_with_other_delims = {
        "semicolon": [i + 1 for i, ln in enumerate(physical_lines) if ";" in ln],
        "pipe": [i + 1 for i, ln in enumerate(physical_lines) if "|" in ln],
    }

    # Parse with csv.reader strictly
    reader = csv.reader(io.StringIO(text, newline=""))
    all_rows = list(reader)
    header = all_rows[0] if all_rows else []
    data_rows = all_rows[1:]  # CSV row numbers start at 2

    # Structure checks
    col_count = len(header)
    header_exact_match = header == EXPECTED_COLUMNS
    header_trimmed_lower = [h.strip().lower() for h in header]
    expected_lower = [c.lower() for c in EXPECTED_COLUMNS]
    header_issues = []
    for i, h in enumerate(header):
        if h != h.strip():
            header_issues.append(f"Col {i+1} '{h}' has leading/trailing whitespace")
        if h != h.lower():
            header_issues.append(f"Col {i+1} '{h}' has uppercase characters")
    missing_cols = [c for c in EXPECTED_COLUMNS if c not in header]
    extra_cols = [h for h in header if h not in EXPECTED_COLUMNS]

    # Row length / malformed checks
    row_len_counter = Counter(len(r) for r in data_rows)
    malformed_rows = []
    empty_rows = []
    partially_populated_rows = []
    records = []  # (csv_row_num, dict)

    for offset, row in enumerate(data_rows):
        csv_row_num = offset + 2
        if len(row) == 0 or all(cell == "" for cell in row):
            empty_rows.append({"row": csv_row_num, "raw": row})
        if len(row) != col_count:
            malformed_rows.append({"row": csv_row_num, "length": len(row), "raw": row})
        rec = {}
        for i, col in enumerate(header):
            rec[col] = row[i] if i < len(row) else "<MISSING_COL>"
        records.append((csv_row_num, rec))
        non_empty_cells = sum(1 for v in rec.values() if v.strip() != "")
        if 0 < non_empty_cells < col_count:
            partially_populated_rows.append(
                {
                    "row": csv_row_num,
                    "empty_cols": [k for k, v in rec.items() if v.strip() == ""],
                    "record": rec,
                }
            )

    # First 5 & last 5 rows
    sample_first = [{"row": rn, **rec} for rn, rec in records[:5]]
    sample_last = [{"row": rn, **rec} for rn, rec in records[-5:]]

    # Fields containing commas, quotes, newlines, leading/trailing whitespace
    comma_fields = defaultdict(list)
    newline_fields = defaultdict(list)
    whitespace_padded_fields = defaultdict(list)
    repeated_space_fields = defaultdict(list)
    field_max_len = {}
    field_min_nonempty_len = {}

    for col in header:
        nonempty_lens = []
        max_len_info = (0, None, "")
        for rn, rec in records:
            v = rec[col]
            if "," in v:
                comma_fields[col].append({"row": rn, "value": v})
            if "\n" in v or "\r" in v:
                newline_fields[col].append({"row": rn, "value": repr(v)})
            if v != v.strip():
                whitespace_padded_fields[col].append({"row": rn, "value": repr(v)})
            if re.search(r"  +", v) or "\t" in v:
                repeated_space_fields[col].append({"row": rn, "value": repr(v)})
            if len(v) > max_len_info[0]:
                max_len_info = (len(v), rn, v)
            if v != "":
                nonempty_lens.append((len(v), rn, v))
        field_max_len[col] = {
            "length": max_len_info[0],
            "row": max_len_info[1],
            "value": max_len_info[2],
        }
        if nonempty_lens:
            min_len = min(nonempty_lens, key=lambda x: x[0])
            field_min_nonempty_len[col] = {
                "length": min_len[0],
                "row": min_len[1],
                "value": min_len[2],
            }

    # Missing values analysis
    missing_summary = {}
    for col in header:
        empty_exact = []
        ws_only = []
        placeholders = []
        zeros = []
        for rn, rec in records:
            v = rec[col]
            if v == "":
                empty_exact.append(rn)
            elif v.strip() == "":
                ws_only.append({"row": rn, "value": repr(v)})
            elif is_placeholder(v):
                placeholders.append({"row": rn, "value": v})
            if v.strip() == "0":
                zeros.append(rn)
        missing_total = len(empty_exact) + len(ws_only)
        total = len(records)
        missing_summary[col] = {
            "total": total,
            "empty_exact_count": len(empty_exact),
            "empty_exact_rows_sample": empty_exact[:20],
            "whitespace_only_count": len(ws_only),
            "whitespace_only": ws_only,
            "placeholder_count": len(placeholders),
            "placeholders": placeholders,
            "missing_blank_or_ws_count": missing_total,
            "non_missing_count": total - missing_total,
            "missing_pct": round((missing_total / total) * 100, 2) if total else 0,
            "zero_string_count": len(zeros),
            "zero_string_rows": zeros[:20],
        }

    # Company number analysis & duplicates
    cn_raw = defaultdict(list)
    cn_norm = defaultdict(list)
    cn_patterns = Counter()
    cn_non_alnum = []
    cn_lengths = Counter()
    cn_uppercase_issues = []

    for rn, rec in records:
        cn = rec["company_number"]
        if cn.strip() != "":
            cn_raw[cn].append((rn, rec))
            cn_norm[cn.strip().upper()].append((rn, rec))
            cn_lengths[len(cn)] += 1
            if cn != cn.upper():
                cn_uppercase_issues.append({"row": rn, "value": cn})
            if not re.fullmatch(r"[A-Za-z0-9]+", cn):
                cn_non_alnum.append({"row": rn, "value": cn})
            # Check standard Indian CIN regex (21 chars)
            if re.fullmatch(r"[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}", cn):
                cn_patterns["STANDARD_CIN_21"] += 1
            elif re.fullmatch(r"[A-Za-z]+-\d+", cn):
                cn_patterns["PREFIX_DASH_NUM"] += 1
            else:
                # generic mask
                mask = re.sub(r"[A-Z]", "A", re.sub(r"[a-z]", "a", re.sub(r"\d", "D", cn)))
                cn_patterns[f"OTHER:{mask}"] += 1
        else:
            cn_patterns["<EMPTY>"] += 1

    dup_cn_exact = {}
    for k, items in cn_raw.items():
        if len(items) > 1:
            rows_info = [{"row": rn, **rec} for rn, rec in items]
            unique_payloads = {tuple(rec[c] for c in header) for _, rec in items}
            dup_cn_exact[k] = {
                "count": len(items),
                "rows": [rn for rn, _ in items],
                "identical_all_fields": len(unique_payloads) == 1,
                "records": rows_info,
            }

    dup_cn_norm_only = {}
    for k, items in cn_norm.items():
        raw_vals = {rec["company_number"] for _, rec in items}
        if len(items) > 1 and len(raw_vals) > 1:
            dup_cn_norm_only[k] = {
                "count": len(items),
                "raw_variants": list(raw_vals),
                "rows": [rn for rn, _ in items],
                "records": [{"row": rn, **rec} for rn, rec in items],
            }

    # Check if any duplicate exists after stripping spaces/case
    dup_cn_norm_all = {k: [rn for rn, _ in v] for k, v in cn_norm.items() if len(v) > 1}

    # Completely duplicated rows
    full_row_raw = defaultdict(list)
    full_row_trim = defaultdict(list)
    for rn, rec in records:
        full_row_raw[tuple(rec[c] for c in header)].append(rn)
        full_row_trim[tuple(rec[c].strip().lower() for c in header)].append(rn)

    exact_dup_rows = [
        {"rows": rns, "record": dict(zip(header, key))}
        for key, rns in full_row_raw.items()
        if len(rns) > 1
    ]
    trim_dup_rows = [
        {"rows": rns, "record": dict(zip(header, key))}
        for key, rns in full_row_trim.items()
        if len(rns) > 1
    ]

    # Duplicate names, old_names, (name, old_name)
    name_raw = defaultdict(list)
    name_norm = defaultdict(list)
    old_name_raw = defaultdict(list)
    old_name_norm = defaultdict(list)
    pair_raw = defaultdict(list)
    pair_norm = defaultdict(list)

    for rn, rec in records:
        nm = rec["name"]
        onm = rec["old_name"]
        if nm.strip() != "":
            name_raw[nm].append((rn, rec))
            name_norm[re.sub(r"\s+", " ", nm.strip()).lower()].append((rn, rec))
        if onm.strip() != "":
            old_name_raw[onm].append((rn, rec))
            old_name_norm[re.sub(r"\s+", " ", onm.strip()).lower()].append((rn, rec))
        pair_raw[(nm, onm)].append((rn, rec))
        pair_norm[
            (
                re.sub(r"\s+", " ", nm.strip()).lower(),
                re.sub(r"\s+", " ", onm.strip()).lower(),
            )
        ].append((rn, rec))

    dup_names_exact = [
        {"name": k, "rows": [rn for rn, _ in v], "company_numbers": [r["company_number"] for _, r in v]}
        for k, v in name_raw.items()
        if len(v) > 1
    ]
    dup_names_norm = [
        {
            "norm_name": k,
            "raw_variants": sorted({r["name"] for _, r in v}),
            "rows": [rn for rn, _ in v],
            "company_numbers": [r["company_number"] for _, r in v],
        }
        for k, v in name_norm.items()
        if len(v) > 1
    ]
    dup_old_names_exact = [
        {"old_name": k, "rows": [rn for rn, _ in v], "company_numbers": [r["company_number"] for _, r in v]}
        for k, v in old_name_raw.items()
        if len(v) > 1
    ]
    dup_old_names_norm = [
        {
            "norm_old_name": k,
            "raw_variants": sorted({r["old_name"] for _, r in v}),
            "rows": [rn for rn, _ in v],
            "company_numbers": [r["company_number"] for _, r in v],
        }
        for k, v in old_name_norm.items()
        if len(v) > 1
    ]
    dup_pairs_exact = [
        {"name": k[0], "old_name": k[1], "rows": [rn for rn, _ in v]}
        for k, v in pair_raw.items()
        if len(v) > 1
    ]
    dup_pairs_norm = [
        {
            "norm_pair": k,
            "raw_variants": sorted({(r["name"], r["old_name"]) for _, r in v}),
            "rows": [rn for rn, _ in v],
        }
        for k, v in pair_norm.items()
        if len(v) > 1
    ]

    # Name & old_name deep inspection
    def analyze_name_col(col_name: str) -> dict:
        suffix_counts = Counter()
        special_char_rows = []
        all_caps_rows = []
        all_lower_rows = []
        mixed_weird_case = []
        digits_or_symbols_only = []
        contains_digits = []
        lengths = []
        non_ascii = []
        ampersand_rows = []
        dot_rows = []
        paren_rows = []
        hyphen_rows = []
        apostrophe_rows = []
        unusual_chars_counter = Counter()
        empty_vals_rows = []

        for rn, rec in records:
            v = rec[col_name]
            if v == "":
                empty_vals_rows.append(rn)
                continue
            lengths.append((len(v), rn, v))
            suffix_counts[classify_suffix(v)] += 1

            s = v.strip()
            if s and not re.search(r"[A-Za-z]", s):
                digits_or_symbols_only.append({"row": rn, "value": v})
            if re.search(r"\d", s):
                contains_digits.append({"row": rn, "value": v})
            if any(ord(ch) >= 128 for ch in s):
                non_ascii.append({"row": rn, "value": v})

            # Letters-only checks
            alpha = re.sub(r"[^A-Za-z]", "", s)
            if alpha:
                if alpha.isupper():
                    all_caps_rows.append({"row": rn, "value": v})
                elif alpha.islower():
                    all_lower_rows.append({"row": rn, "value": v})
                else:
                    # Check words that are all lower (excluding common connectors like 'and', 'of')
                    words = re.findall(r"[A-Za-z]+", s)
                    weird = [
                        w
                        for w in words
                        if (w.islower() and w not in {"and", "of", "the", "in", "for", "by", "on", "to", "a", "at"})
                        or (len(w) > 3 and w[0].islower() and any(c.isupper() for c in w[1:]))
                    ]
                    if weird:
                        mixed_weird_case.append({"row": rn, "value": v, "words": weird})

            # Special chars outside A-Z a-z 0-9 space
            specials = re.findall(r"[^A-Za-z0-9 ]", s)
            if specials:
                special_char_rows.append({"row": rn, "value": v, "chars": "".join(sorted(set(specials)))})
                for ch in specials:
                    unusual_chars_counter[ch] += 1
            if "&" in s:
                ampersand_rows.append({"row": rn, "value": v})
            if "." in s:
                dot_rows.append({"row": rn, "value": v})
            if "(" in s or ")" in s:
                paren_rows.append({"row": rn, "value": v})
            if "-" in s:
                hyphen_rows.append({"row": rn, "value": v})
            if "'" in s:
                apostrophe_rows.append({"row": rn, "value": v})

        lengths_sorted = sorted(lengths, key=lambda x: x[0])
        # Group exact suffix pattern ignoring word casing breakdown
        suffix_family = Counter()
        for k, cnt in suffix_counts.items():
            fam = k.split(" (")[0]
            suffix_family[fam] += cnt

        return {
            "non_empty_count": len(lengths),
            "empty_count": len(empty_vals_rows),
            "suffix_families": dict(suffix_family.most_common()),
            "suffix_exact_top": dict(suffix_counts.most_common(40)),
            "digits_or_symbols_only": digits_or_symbols_only,
            "contains_digits_count": len(contains_digits),
            "contains_digits_examples": contains_digits[:20],
            "non_ascii": non_ascii,
            "all_caps_count": len(all_caps_rows),
            "all_caps_examples": all_caps_rows[:25],
            "all_lower_count": len(all_lower_rows),
            "all_lower_examples": all_lower_rows[:25],
            "mixed_weird_case_count": len(mixed_weird_case),
            "mixed_weird_case_examples": mixed_weird_case[:25],
            "special_char_row_count": len(special_char_rows),
            "special_char_freq": dict(unusual_chars_counter.most_common()),
            "special_char_examples": special_char_rows[:25],
            "ampersand_count": len(ampersand_rows),
            "dot_count": len(dot_rows),
            "paren_count": len(paren_rows),
            "paren_examples": paren_rows[:20],
            "hyphen_count": len(hyphen_rows),
            "hyphen_examples": hyphen_rows[:20],
            "apostrophe_count": len(apostrophe_rows),
            "apostrophe_examples": apostrophe_rows[:20],
            "shortest_10": [{"length": l, "row": r, "value": v} for l, r, v in lengths_sorted[:10]],
            "longest_10": [{"length": l, "row": r, "value": v} for l, r, v in lengths_sorted[-10:][::-1]],
            "very_short_le_10": [{"length": l, "row": r, "value": v} for l, r, v in lengths_sorted if l <= 10],
            "very_long_ge_55": [{"length": l, "row": r, "value": v} for l, r, v in lengths_sorted if l >= 55],
            "avg_length": round(sum(l for l, _, _ in lengths) / len(lengths), 2) if lengths else 0,
        }

    name_analysis = analyze_name_col("name")
    old_name_analysis = analyze_name_col("old_name")

    # old_name vs name comparisons
    old_eq_new_exact = []
    old_eq_new_ci = []
    old_eq_new_nosuffix = []
    old_substring_of_new = []
    new_substring_of_old = []

    def strip_suffix(s: str) -> str:
        s = re.sub(r"\s+", " ", s.strip().lower())
        s = re.sub(
            r"\b(private\s+limited|pvt\.?\s*ltd\.?|pvt\.?\s*limited|private\s+ltd\.?|public\s+limited|limited|ltd\.?|llp|\(opc\)\s*private\s+limited)\.?$",
            "",
            s,
        ).strip()
        s = re.sub(r"[^a-z0-9 ]", "", s).strip()
        return s

    for rn, rec in records:
        nm = rec["name"]
        onm = rec["old_name"]
        if onm.strip() == "":
            continue
        if nm == onm:
            old_eq_new_exact.append({"row": rn, "company_number": rec["company_number"], "name": nm, "old_name": onm})
        elif nm.strip().lower() == onm.strip().lower():
            old_eq_new_ci.append({"row": rn, "company_number": rec["company_number"], "name": nm, "old_name": onm})
        elif strip_suffix(nm) == strip_suffix(onm) and strip_suffix(nm) != "":
            old_eq_new_nosuffix.append({"row": rn, "company_number": rec["company_number"], "name": nm, "old_name": onm})
        if nm.strip() and onm.strip():
            if onm.strip().lower() in nm.strip().lower() and nm.strip().lower() != onm.strip().lower():
                old_substring_of_new.append({"row": rn, "name": nm, "old_name": onm})
            if nm.strip().lower() in onm.strip().lower() and nm.strip().lower() != onm.strip().lower():
                new_substring_of_old.append({"row": rn, "name": nm, "old_name": onm})

    # State analysis
    state_counter = Counter(rec["state"] for _, rec in records)
    state_norm_map = defaultdict(set)
    state_rows = defaultdict(list)
    for rn, rec in records:
        st = rec["state"]
        state_norm_map[re.sub(r"\s+", " ", st.strip().lower())].add(st)
        state_rows[st].append(rn)

    state_variants = {k: sorted(v) for k, v in state_norm_map.items() if len(v) > 1}
    states_not_exact_standard = []
    for st, cnt in state_counter.most_common():
        if st.strip() == "":
            states_not_exact_standard.append({"state": st, "count": cnt, "note": "EMPTY"})
        elif st not in INDIAN_STATES_AND_UTS:
            close = difflib.get_close_matches(st.strip(), INDIAN_STATES_AND_UTS, n=3, cutoff=0.6)
            states_not_exact_standard.append(
                {
                    "state": st,
                    "count": cnt,
                    "rows": state_rows[st][:20],
                    "close_matches": close,
                }
            )

    # Pairwise close matches among actual states
    actual_nonempty_states = [s for s in state_counter if s.strip() != ""]
    state_pairwise_similar = []
    for i in range(len(actual_nonempty_states)):
        for j in range(i + 1, len(actual_nonempty_states)):
            a, b = actual_nonempty_states[i], actual_nonempty_states[j]
            ratio = difflib.SequenceMatcher(None, a.lower().strip(), b.lower().strip()).ratio()
            if ratio >= 0.72:
                state_pairwise_similar.append({"a": a, "b": b, "similarity": round(ratio, 3)})

    # Status analysis
    status_counter = Counter(rec["status"] for _, rec in records)
    status_norm_map = defaultdict(set)
    status_rows = defaultdict(list)
    for rn, rec in records:
        st = rec["status"]
        status_norm_map[re.sub(r"\s+", " ", st.strip().lower())].add(st)
        status_rows[st].append(rn)
    status_variants = {k: sorted(v) for k, v in status_norm_map.items() if len(v) > 1}

    actual_nonempty_statuses = [s for s in status_counter if s.strip() != ""]
    status_pairwise_similar = []
    for i in range(len(actual_nonempty_statuses)):
        for j in range(i + 1, len(actual_nonempty_statuses)):
            a, b = actual_nonempty_statuses[i], actual_nonempty_statuses[j]
            ratio = difflib.SequenceMatcher(None, a.lower().strip(), b.lower().strip()).ratio()
            if ratio >= 0.65:
                status_pairwise_similar.append({"a": a, "b": b, "similarity": round(ratio, 3)})

    # Incorporation date analysis
    date_patterns = Counter()
    valid_dates = []
    invalid_dates = []
    missing_dates = []
    future_dates = []
    old_dates_pre_1950 = []
    old_dates_pre_1990 = []
    non_iso_dates = []
    ambiguous_dates = []
    padded_dates = []
    decade_counts = Counter()

    for rn, rec in records:
        d = rec["incorporated"]
        date_patterns[date_pattern(d)] += 1
        if d.strip() == "":
            missing_dates.append({"row": rn, "value": repr(d)})
            continue
        if d != d.strip():
            padded_dates.append({"row": rn, "value": repr(d)})
        ds = d.strip()
        parsed = None
        fmt_used = None
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", ds):
            try:
                parsed = datetime.date.fromisoformat(ds)
                fmt_used = "YYYY-MM-DD"
            except ValueError as e:
                invalid_dates.append({"row": rn, "value": d, "error": str(e), "company_number": rec["company_number"], "name": rec["name"]})
        else:
            non_iso_dates.append({"row": rn, "value": d, "company_number": rec["company_number"], "name": rec["name"]})
            # Try alternative formats to check if parseable & whether ambiguous
            matched_fmts = []
            for fmt in ("%d-%m-%Y", "%m-%d-%Y", "%d/%m/%Y", "%m/%d/%Y", "%Y/%m/%d", "%d.%m.%Y", "%Y.%m.%d", "%d %b %Y", "%d %B %Y"):
                try:
                    dt = datetime.datetime.strptime(ds, fmt).date()
                    matched_fmts.append((fmt, dt))
                except ValueError:
                    pass
            if len(matched_fmts) > 1:
                distinct_dts = {dt for _, dt in matched_fmts}
                if len(distinct_dts) > 1:
                    ambiguous_dates.append(
                        {"row": rn, "value": d, "possible_interpretations": [f"{fmt}: {dt.isoformat()}" for fmt, dt in matched_fmts]}
                    )
                parsed = matched_fmts[0][1]
                fmt_used = matched_fmts[0][0]
            elif len(matched_fmts) == 1:
                fmt_used, parsed = matched_fmts[0]
            else:
                invalid_dates.append({"row": rn, "value": d, "error": "Unrecognized format", "company_number": rec["company_number"], "name": rec["name"]})

        if parsed is not None:
            valid_dates.append((parsed, rn, d, fmt_used, rec["company_number"], rec["name"]))
            decade = f"{(parsed.year // 10) * 10}s"
            decade_counts[decade] += 1
            if parsed > INSPECTION_DATE:
                future_dates.append({"row": rn, "date": d, "parsed": parsed.isoformat(), "company_number": rec["company_number"], "name": rec["name"]})
            if parsed.year < 1950:
                old_dates_pre_1950.append({"row": rn, "date": d, "company_number": rec["company_number"], "name": rec["name"]})
            if parsed.year < 1990:
                old_dates_pre_1990.append({"row": rn, "date": d, "company_number": rec["company_number"], "name": rec["name"]})

    valid_dates.sort(key=lambda x: x[0])
    year_counts = Counter(x[0].year for x in valid_dates)

    # Paid-up capital analysis
    cap_patterns = Counter()
    valid_caps = []  # (Decimal, rn, raw, cn, name)
    missing_caps = []
    non_numeric_caps = []
    zero_caps = []
    negative_caps = []
    decimal_caps = []
    comma_caps = []
    currency_caps = []
    padded_caps = []

    for rn, rec in records:
        v = rec["paid_up_capital_inr"]
        cap_patterns[number_pattern(v)] += 1
        if v.strip() == "":
            missing_caps.append({"row": rn, "value": repr(v), "company_number": rec["company_number"], "name": rec["name"]})
            continue
        if v != v.strip():
            padded_caps.append({"row": rn, "value": repr(v)})
        vs = v.strip()
        if "," in vs:
            comma_caps.append({"row": rn, "value": v})
        if any(sym in vs for sym in ("₹", "$", "INR", "Rs", "rs")):
            currency_caps.append({"row": rn, "value": v})
        try:
            # Strict parse without stripping commas/currency
            dec = Decimal(vs)
            if not dec.is_finite():
                raise InvalidOperation("Non-finite decimal")
            valid_caps.append((dec, rn, v, rec["company_number"], rec["name"]))
            if "." in vs:
                decimal_caps.append({"row": rn, "value": v, "company_number": rec["company_number"], "name": rec["name"]})
            if dec == 0:
                zero_caps.append({"row": rn, "value": v, "company_number": rec["company_number"], "name": rec["name"]})
            elif dec < 0:
                negative_caps.append({"row": rn, "value": v, "company_number": rec["company_number"], "name": rec["name"]})
        except InvalidOperation:
            non_numeric_caps.append({"row": rn, "value": v, "company_number": rec["company_number"], "name": rec["name"]})

    dec_values = sorted(x[0] for x in valid_caps)
    valid_caps_sorted = sorted(valid_caps, key=lambda x: x[0])

    def percentile(sorted_vals: list[Decimal], p: float) -> str:
        if not sorted_vals:
            return "N/A"
        k = (len(sorted_vals) - 1) * (p / 100.0)
        f = int(k)
        c = min(f + 1, len(sorted_vals) - 1)
        d = k - f
        val = sorted_vals[f] + (sorted_vals[c] - sorted_vals[f]) * Decimal(str(d))
        return f"{val:,.2f}"

    cap_buckets = Counter()
    for dec in dec_values:
        if dec < 0:
            cap_buckets["< 0 (Negative)"] += 1
        elif dec == 0:
            cap_buckets["0"] += 1
        elif dec < 100_000:
            cap_buckets["1 – 99,999"] += 1
        elif dec < 1_000_000:
            cap_buckets["100,000 – 999,999 (1L – <10L)"] += 1
        elif dec < 10_000_000:
            cap_buckets["1,000,000 – 9,999,999 (10L – <1Cr)"] += 1
        elif dec < 100_000_000:
            cap_buckets["10,000,000 – 99,999,999 (1Cr – <10Cr)"] += 1
        elif dec < 1_000_000_000:
            cap_buckets["100,000,000 – 999,999,999 (10Cr – <100Cr)"] += 1
        else:
            cap_buckets[">= 1,000,000,000 (>= 100Cr)"] += 1

    # Also compute mean/median excluding 0 and negative for insight
    pos_vals = [d for d in dec_values if d > 0]
    cap_stats = {}
    if dec_values:
        cap_stats = {
            "valid_numeric_count": len(dec_values),
            "min": str(dec_values[0]),
            "max": str(dec_values[-1]),
            "sum": str(sum(dec_values)),
            "mean": f"{(sum(dec_values) / Decimal(len(dec_values))):,.2f}",
            "median": f"{statistics.median(dec_values):,.2f}",
            "min_positive": str(pos_vals[0]) if pos_vals else "N/A",
            "mean_positive_only": f"{(sum(pos_vals) / Decimal(len(pos_vals))):,.2f}" if pos_vals else "N/A",
            "median_positive_only": f"{statistics.median(pos_vals):,.2f}" if pos_vals else "N/A",
            "p10": percentile(dec_values, 10),
            "p25": percentile(dec_values, 25),
            "p75": percentile(dec_values, 75),
            "p90": percentile(dec_values, 90),
            "p95": percentile(dec_values, 95),
            "p99": percentile(dec_values, 99),
            "buckets": dict(cap_buckets),
            "lowest_15": [
                {"row": rn, "value": raw_v, "company_number": cn, "name": nm}
                for _, rn, raw_v, cn, nm in valid_caps_sorted[:15]
            ],
            "lowest_10_positive": [
                {"row": rn, "value": raw_v, "company_number": cn, "name": nm}
                for d, rn, raw_v, cn, nm in valid_caps_sorted
                if d > 0
            ][:10],
            "highest_15": [
                {"row": rn, "value": raw_v, "company_number": cn, "name": nm}
                for _, rn, raw_v, cn, nm in valid_caps_sorted[-15:][::-1]
            ],
        }

    # Check if any record has leading/trailing whitespace across ANY column
    any_ws_padded_rows = sum(
        1 for _, rec in records if any(v != v.strip() for v in rec.values())
    )

    # Check for cross-field anomalies: e.g., duplicate company_number with different incorporation dates/names
    # Already covered in dup_cn_exact

    # Check if company_number state code or year matches state / incorporated (only if CIN format!)
    cin_year_mismatches = []
    for rn, rec in records:
        cn = rec["company_number"].strip()
        m = re.fullmatch(r"[LU]\d{5}([A-Z]{2})(\d{4})[A-Z]{3}\d{6}", cn)
        if m:
            cin_state, cin_yr = m.group(1), int(m.group(2))
            ds = rec["incorporated"].strip()
            if re.fullmatch(r"\d{4}-\d{2}-\d{2}", ds):
                try:
                    dt = datetime.date.fromisoformat(ds)
                    if dt.year != cin_yr:
                        cin_year_mismatches.append(
                            {
                                "row": rn,
                                "company_number": cn,
                                "cin_year": cin_yr,
                                "incorporated": ds,
                                "name": rec["name"],
                            }
                        )
                except ValueError:
                    pass

    # Check uniqueness of CIN prefixes (first 15 chars, etc.) just as structural insight
    cin_prefix_samples = Counter(rec["company_number"].strip()[:1] for _, rec in records if rec["company_number"].strip())
    cin_state_codes = Counter()
    for _, rec in records:
        cn = rec["company_number"].strip()
        m = re.fullmatch(r"[LU]\d{5}([A-Z]{2})(\d{4})[A-Z]{3}\d{6}", cn)
        if m:
            cin_state_codes[m.group(1)] += 1

    # Check state vs CIN state code consistency if CIN
    cin_state_map_examples = defaultdict(Counter)
    for _, rec in records:
        cn = rec["company_number"].strip()
        m = re.fullmatch(r"[LU]\d{5}([A-Z]{2})(\d{4})[A-Z]{3}\d{6}", cn)
        if m:
            cin_state_map_examples[rec["state"]][m.group(1)] += 1

    # Check unique name counts & suffix normalization impact
    normalized_core_names = defaultdict(list)
    for rn, rec in records:
        core = strip_suffix(rec["name"])
        if core:
            normalized_core_names[core].append({"row": rn, "company_number": rec["company_number"], "name": rec["name"]})
    dup_core_names = [
        {"core": k, "items": v} for k, v in normalized_core_names.items() if len(v) > 1
    ]

    # Check if any old_name matches another company's current name!
    current_name_lookup = defaultdict(list)
    for rn, rec in records:
        key = re.sub(r"\s+", " ", rec["name"].strip().lower())
        if key:
            current_name_lookup[key].append((rn, rec["company_number"], rec["name"]))
    old_matches_other_current = []
    for rn, rec in records:
        okey = re.sub(r"\s+", " ", rec["old_name"].strip().lower())
        if okey and okey in current_name_lookup:
            for mrn, mcn, mnm in current_name_lookup[okey]:
                if mrn != rn:
                    old_matches_other_current.append(
                        {
                            "row": rn,
                            "company_number": rec["company_number"],
                            "name": rec["name"],
                            "old_name": rec["old_name"],
                            "matches_row": mrn,
                            "matches_company_number": mcn,
                            "matches_name": mnm,
                        }
                    )

    report = {
        "file_info": {
            "name": CSV_PATH.name,
            "path": str(CSV_PATH.resolve()),
            "size_bytes": stat.st_size,
            "size_kb": round(stat.st_size / 1024, 2),
            "last_modified": datetime.datetime.fromtimestamp(stat.st_mtime).isoformat(sep=" "),
            "sha256": file_hash,
            "inspection_date": INSPECTION_DATE.isoformat(),
            "encoding_details": enc,
            "sniffer": sniff_info,
            "sniffer_has_header": has_header_sniff,
            "physical_line_count": len(physical_lines),
            "raw_blank_line_numbers": raw_blank_lines,
            "physical_comma_count_distribution": dict(sorted(physical_comma_counts.items())),
            "lines_with_quotes_count": len(lines_with_quotes),
            "lines_with_quotes_sample": lines_with_quotes[:20],
            "lines_with_semicolon": lines_with_other_delims["semicolon"][:20],
            "lines_with_pipe": lines_with_other_delims["pipe"][:20],
        },
        "structure": {
            "expected_columns": EXPECTED_COLUMNS,
            "actual_columns": header,
            "actual_column_count": col_count,
            "exact_match": header_exact_match,
            "case_insensitive_trimmed_match": header_trimmed_lower == expected_lower,
            "missing_columns": missing_cols,
            "extra_columns": extra_cols,
            "header_issues": header_issues,
        },
        "record_count": {
            "expected_records": EXPECTED_RECORD_COUNT,
            "actual_data_rows": len(data_rows),
            "total_csv_rows_incl_header": len(all_rows),
            "matches_expected": len(data_rows) == EXPECTED_RECORD_COUNT,
            "row_length_distribution": dict(row_len_counter),
            "empty_rows_count": len(empty_rows),
            "empty_rows": empty_rows,
            "malformed_rows_count": len(malformed_rows),
            "malformed_rows": malformed_rows,
            "partially_populated_rows_count": len(partially_populated_rows),
            "partially_populated_rows_sample": partially_populated_rows[:20],
        },
        "samples": {
            "first_5": sample_first,
            "last_5": sample_last,
        },
        "formatting_checks": {
            "any_ws_padded_row_count": any_ws_padded_rows,
            "whitespace_padded_fields": {k: {"count": len(v), "examples": v[:20]} for k, v in whitespace_padded_fields.items()},
            "repeated_space_fields": {k: {"count": len(v), "examples": v[:20]} for k, v in repeated_space_fields.items()},
            "comma_fields": {k: {"count": len(v), "examples": v[:20]} for k, v in comma_fields.items()},
            "newline_fields": {k: {"count": len(v), "examples": v[:20]} for k, v in newline_fields.items()},
            "field_max_lengths": field_max_len,
            "field_min_nonempty_lengths": field_min_nonempty_len,
        },
        "missing_values": missing_summary,
        "duplicates": {
            "total_non_empty_company_numbers": sum(1 for _, r in records if r["company_number"].strip() != ""),
            "unique_company_numbers_exact": len(cn_raw),
            "unique_company_numbers_normalized": len(cn_norm),
            "company_number_lengths": dict(sorted(cn_lengths.items())),
            "company_number_patterns": dict(cn_patterns.most_common(30)),
            "company_number_uppercase_issues_count": len(cn_uppercase_issues),
            "company_number_uppercase_issues": cn_uppercase_issues[:20],
            "company_number_non_alnum_count": len(cn_non_alnum),
            "company_number_non_alnum": cn_non_alnum[:20],
            "duplicate_company_numbers_exact_count": len(dup_cn_exact),
            "duplicate_company_numbers_affected_rows": sum(v["count"] for v in dup_cn_exact.values()),
            "duplicate_company_numbers_exact": dup_cn_exact,
            "duplicate_company_numbers_norm_only_diff": dup_cn_norm_only,
            "duplicate_company_numbers_norm_all_count": len(dup_cn_norm_all),
            "exact_duplicate_full_rows_count": len(exact_dup_rows),
            "exact_duplicate_full_rows": exact_dup_rows,
            "trim_ci_duplicate_full_rows_count": len(trim_dup_rows),
            "trim_ci_duplicate_full_rows": trim_dup_rows,
            "duplicate_names_exact_count": len(dup_names_exact),
            "duplicate_names_exact": dup_names_exact,
            "duplicate_names_norm_count": len(dup_names_norm),
            "duplicate_names_norm": dup_names_norm,
            "duplicate_core_names_count": len(dup_core_names),
            "duplicate_core_names": dup_core_names[:30],
            "duplicate_old_names_exact_count": len(dup_old_names_exact),
            "duplicate_old_names_exact": dup_old_names_exact,
            "duplicate_old_names_norm_count": len(dup_old_names_norm),
            "duplicate_old_names_norm": dup_old_names_norm,
            "duplicate_name_old_pair_exact_count": len(dup_pairs_exact),
            "duplicate_name_old_pair_exact": dup_pairs_exact,
            "duplicate_name_old_pair_norm_count": len(dup_pairs_norm),
            "duplicate_name_old_pair_norm": dup_pairs_norm,
            "old_matches_other_current_count": len(old_matches_other_current),
            "old_matches_other_current": old_matches_other_current[:25],
        },
        "name_analysis": name_analysis,
        "old_name_analysis": old_name_analysis,
        "old_vs_new_name": {
            "exact_equal_count": len(old_eq_new_exact),
            "exact_equal": old_eq_new_exact,
            "ci_trimmed_equal_only_count": len(old_eq_new_ci),
            "ci_trimmed_equal_only": old_eq_new_ci,
            "same_core_without_suffix_count": len(old_eq_new_nosuffix),
            "same_core_without_suffix": old_eq_new_nosuffix[:30],
            "old_substring_of_new_count": len(old_substring_of_new),
            "old_substring_of_new_examples": old_substring_of_new[:15],
            "new_substring_of_old_count": len(new_substring_of_old),
            "new_substring_of_old_examples": new_substring_of_old[:15],
        },
        "state_analysis": {
            "distinct_count": len(state_counter),
            "counts": dict(state_counter.most_common()),
            "normalization_variants": state_variants,
            "not_exact_standard_indian_name": states_not_exact_standard,
            "pairwise_similar": state_pairwise_similar,
        },
        "status_analysis": {
            "distinct_count": len(status_counter),
            "counts": dict(status_counter.most_common()),
            "rows_by_status_sample": {k: v[:10] for k, v in status_rows.items()},
            "normalization_variants": status_variants,
            "pairwise_similar": status_pairwise_similar,
        },
        "incorporated_analysis": {
            "date_patterns": dict(date_patterns.most_common()),
            "valid_count": len(valid_dates),
            "missing_count": len(missing_dates),
            "missing": missing_dates,
            "invalid_count": len(invalid_dates),
            "invalid": invalid_dates,
            "non_iso_count": len(non_iso_dates),
            "non_iso_examples": non_iso_dates[:30],
            "ambiguous_count": len(ambiguous_dates),
            "ambiguous": ambiguous_dates[:30],
            "padded_count": len(padded_dates),
            "padded": padded_dates[:20],
            "earliest_5": [
                {"row": r, "raw": d, "parsed": p.isoformat(), "company_number": cn, "name": nm}
                for p, r, d, _, cn, nm in valid_dates[:5]
            ],
            "latest_5": [
                {"row": r, "raw": d, "parsed": p.isoformat(), "company_number": cn, "name": nm}
                for p, r, d, _, cn, nm in valid_dates[-5:][::-1]
            ],
            "future_dates_count": len(future_dates),
            "future_dates": future_dates,
            "pre_1950_count": len(old_dates_pre_1950),
            "pre_1950": old_dates_pre_1950,
            "pre_1990_count": len(old_dates_pre_1990),
            "pre_1990": old_dates_pre_1990[:25],
            "decade_counts": dict(sorted(decade_counts.items())),
            "min_year": min(year_counts) if year_counts else None,
            "max_year": max(year_counts) if year_counts else None,
            "year_counts": dict(sorted(year_counts.items())),
        },
        "paid_up_capital_analysis": {
            "patterns": dict(cap_patterns.most_common()),
            "missing_count": len(missing_caps),
            "missing": missing_caps,
            "zero_count": len(zero_caps),
            "zero_examples": zero_caps[:25],
            "negative_count": len(negative_caps),
            "negative": negative_caps,
            "decimal_count": len(decimal_caps),
            "decimal_examples": decimal_caps[:25],
            "comma_count": len(comma_caps),
            "comma_examples": comma_caps[:20],
            "currency_symbol_count": len(currency_caps),
            "currency_symbol_examples": currency_caps[:20],
            "padded_count": len(padded_caps),
            "padded_examples": padded_caps[:20],
            "non_numeric_count": len(non_numeric_caps),
            "non_numeric": non_numeric_caps,
            "stats": cap_stats,
        },
        "cross_field_checks": {
            "cin_prefix_counts": dict(cin_prefix_samples.most_common()),
            "cin_state_codes_count": len(cin_state_codes),
            "cin_state_codes": dict(cin_state_codes.most_common()),
            "cin_year_mismatches_count": len(cin_year_mismatches),
            "cin_year_mismatches": cin_year_mismatches[:30],
            "cin_state_vs_state_col": {k: dict(v) for k, v in sorted(cin_state_map_examples.items())},
        },
    }

    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
