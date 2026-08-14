import os


# ==========================================
# PDF
# ==========================================

def extract_pdf(path):

    import PyPDF2

    text = ""

    with open(
        path,
        "rb"
    ) as file:

        reader = PyPDF2.PdfReader(file)

        for page in reader.pages:

            page_text = page.extract_text()

            if page_text:

                text += page_text + "\n"

    return text


# ==========================================
# DOCX
# ==========================================

def extract_docx(path):

    from docx import Document

    document = Document(path)

    text = ""

    for paragraph in document.paragraphs:

        text += paragraph.text + "\n"

    return text


# ==========================================
# TXT
# ==========================================

def extract_txt(path):

    with open(
        path,
        "r",
        encoding="utf-8",
        errors="ignore"
    ) as file:

        return file.read()


# ==========================================
# MAIN EXTRACT FUNCTION
# ==========================================

def extract_text(path):

    extension = os.path.splitext(
        path
    )[1].lower()


    if extension == ".pdf":

        return extract_pdf(path)


    elif extension == ".docx":

        return extract_docx(path)


    elif extension == ".txt":

        return extract_txt(path)


    else:

        raise ValueError(
            "Unsupported file type."
        )