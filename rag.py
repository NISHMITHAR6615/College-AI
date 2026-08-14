import chromadb

from sentence_transformers import SentenceTransformer


# ==========================================
# EMBEDDING MODEL
# ==========================================

model = SentenceTransformer(
    "all-MiniLM-L6-v2"
)


# ==========================================
# CHROMA DATABASE
# ==========================================

client = chromadb.PersistentClient(
    path="./chroma_db"
)


collection = client.get_or_create_collection(
    name="college_documents"
)


# ==========================================
# ADD DOCUMENTS
# ==========================================

def add_documents(chunks):

    if not chunks:

        return 0


    embeddings = model.encode(
        chunks
    ).tolist()


    ids = []

    for i in range(
        len(chunks)
    ):

        ids.append(
            "document_" +
            str(collection.count() + i)
        )


    collection.add(

        documents=chunks,

        embeddings=embeddings,

        ids=ids

    )


    return len(chunks)


# ==========================================
# SEARCH DOCUMENTS
# ==========================================

def search_documents(
    question,
    number_of_results=5
):

    if collection.count() == 0:

        return []


    question_embedding = model.encode(
        [question]
    ).tolist()


    results = collection.query(

        query_embeddings=
            question_embedding,

        n_results=
            min(
                number_of_results,
                collection.count()
            )

    )


    documents = results.get(
        "documents",
        []
    )


    if not documents:

        return []


    return documents[0]


# ==========================================
# ASK AI
# ==========================================

def ask_ai(question):

    documents = search_documents(
        question
    )


    if not documents:

        return (
            "I couldn't find any information "
            "in the uploaded documents."
        )


    # ======================================
    # SIMPLE RELEVANT ANSWER
    # ======================================

    answer_parts = []

    question_words = set(
        question.lower().split()
    )


    for document in documents:

        sentences = document.split(
            "."
        )


        for sentence in sentences:

            sentence_words = set(
                sentence.lower().split()
            )


            common_words = (
                question_words
                & sentence_words
            )


            if len(common_words) >= 1:

                clean_sentence = (
                    sentence.strip()
                )


                if clean_sentence:

                    answer_parts.append(
                        clean_sentence
                    )


            if len(answer_parts) >= 5:

                break


        if len(answer_parts) >= 5:

            break


    if answer_parts:

        return (
            " ".join(answer_parts)
            + "."
        )


    # If no exact matching sentence,
    # return relevant document text.

    return (
        "Here is the most relevant "
        "information I found:\n\n"
        +
        "\n\n".join(documents[:2])
    )