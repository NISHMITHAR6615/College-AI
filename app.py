from flask import Flask, render_template, request, jsonify
from documents import extract_text
from rag import add_documents, ask_ai

import os
from werkzeug.utils import secure_filename


app = Flask(__name__)

UPLOAD_FOLDER = "uploads"

os.makedirs(UPLOAD_FOLDER, exist_ok=True)


ALLOWED_EXTENSIONS = {
    "pdf",
    "docx",
    "txt"
}


def allowed_file(filename):
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower()
        in ALLOWED_EXTENSIONS
    )


# ==========================================
# HOME
# ==========================================

@app.route("/")
def home():
    return render_template("index.html")


# ==========================================
# ASK + MULTIPLE FILE UPLOAD
# ==========================================

@app.route("/ask", methods=["POST"])
def ask():

    try:

        # Get question
        question = request.form.get(
            "question",
            ""
        ).strip()

        # Get uploaded files
        files = request.files.getlist("files")

        uploaded_files = []
        upload_errors = []

        print("\n==============================")
        print("REQUEST RECEIVED")
        print("QUESTION:", question)
        print("FILES RECEIVED:", len(files))
        print("==============================")


        # ======================================
        # PROCESS ALL FILES
        # ======================================

        for file in files:

            if not file or file.filename == "":
                continue


            filename = secure_filename(
                file.filename
            )


            # Check file type
            if not allowed_file(filename):

                upload_errors.append(
                    filename +
                    " - unsupported file type"
                )

                continue


            # ==================================
            # SAVE FILE
            # ==================================

            file_path = os.path.join(
                UPLOAD_FOLDER,
                filename
            )

            file.save(file_path)

            print(
                "UPLOADED:",
                filename
            )


            # ==================================
            # EXTRACT TEXT
            # ==================================

            try:

                text = extract_text(
                    file_path
                )

            except Exception as error:

                upload_errors.append(
                    filename +
                    " - " +
                    str(error)
                )

                continue


            if not text or not text.strip():

                upload_errors.append(
                    filename +
                    " - no readable text"
                )

                continue


            # ==================================
            # CREATE CHUNKS
            # ==================================

            chunk_size = 1000
            overlap = 150

            chunks = []

            start = 0

            while start < len(text):

                end = start + chunk_size

                chunk = text[start:end]

                if chunk.strip():
                    chunks.append(chunk)

                start = end - overlap


            # ==================================
            # ADD TO RAG
            # ==================================

            try:

                stored = add_documents(
                    chunks
                )

                print(
                    "STORED:",
                    stored
                )

                uploaded_files.append(
                    filename
                )

            except Exception as error:

                upload_errors.append(
                    filename +
                    " - " +
                    str(error)
                )


        # ======================================
        # ASK AI
        # ======================================

        answer = ""

        if question:

            try:

                print(
                    "ASKING AI:",
                    question
                )

                answer = ask_ai(
                    question
                )

                print(
                    "AI ANSWER RECEIVED"
                )

            except Exception as error:

                print(
                    "AI ERROR:",
                    error
                )

                return jsonify({
                    "success": False,
                    "error": str(error)
                }), 500


        # ======================================
        # RETURN RESPONSE
        # ======================================

        return jsonify({

            "success": True,

            "answer": answer,

            "uploaded_files":
                uploaded_files,

            "upload_errors":
                upload_errors

        })


    except Exception as error:

        print(
            "SERVER ERROR:",
            error
        )

        return jsonify({

            "success": False,

            "error": str(error)

        }), 500


# ==========================================
# RUN FLASK
# ==========================================

if __name__ == "__main__":

    app.run(
        debug=True
    )