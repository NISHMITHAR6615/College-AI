// ==========================================
// VOICE SEARCH
// ==========================================

const voiceBtn = document.getElementById("voiceBtn");
const questionInput = document.getElementById("questionInput");
const speakNowIndicator = document.getElementById("speakNowIndicator");

if (voiceBtn && questionInput) {
    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        voiceBtn.title =
            "Voice input is not supported. Please use Google Chrome.";
        voiceBtn.disabled = true;
        voiceBtn.style.opacity = "0.5";
    } else {

        const recognition = new SpeechRecognition();

        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = "en-IN";
        recognition.maxAlternatives = 1;

        let isListening = false;

        voiceBtn.addEventListener("click", async (event) => {
            event.preventDefault();

            if (isListening) {
                recognition.stop();
                return;
            }

            try {
                // Ask for microphone permission first
                await navigator.mediaDevices.getUserMedia({
                    audio: true
                });

                recognition.start();

            } catch (error) {
                console.error("Microphone permission error:", error);

                alert(
                    "Microphone access is required. Please allow microphone permission and try again."
                );
            }
        });

        recognition.onstart = () => {
            isListening = true;

            voiceBtn.style.opacity = "0.6";
            voiceBtn.title = "Listening... Click to stop";

            if (speakNowIndicator) {
                speakNowIndicator.style.display = "flex";
            }

            console.log("🎤 Voice recognition started");
        };

        recognition.onresult = (event) => {

            let transcript = "";

            for (
                let i = event.resultIndex;
                i < event.results.length;
                i++
            ) {
                transcript +=
                    event.results[i][0].transcript;
            }

            if (transcript.trim()) {
                questionInput.value = transcript.trim();
                questionInput.focus();

                console.log(
                    "Voice recognized:",
                    transcript
                );
            }
        };

        recognition.onerror = (event) => {

            console.error(
                "Speech recognition error:",
                event.error
            );

            isListening = false;

            voiceBtn.style.opacity = "1";
            voiceBtn.title = "Click to speak";

            if (speakNowIndicator) {
                speakNowIndicator.style.display = "none";
            }

            if (event.error === "not-allowed") {
                alert(
                    "Microphone permission was denied. Please allow microphone access in your browser."
                );
            }

            else if (event.error === "no-speech") {
                console.log(
                    "No speech detected. Please try again."
                );
            }

            else if (event.error === "audio-capture") {
                alert(
                    "Microphone could not be detected."
                );
            }

            else if (event.error === "network") {
                alert(
                    "Speech recognition needs an internet connection."
                );
            }

            else if (event.error === "service-not-allowed") {
                alert(
                    "Speech recognition service is not available in this browser."
                );
            }

            else {
                console.log(
                    "Voice error:",
                    event.error
                );
            }
        };

        recognition.onend = () => {

            isListening = false;

            voiceBtn.style.opacity = "1";
            voiceBtn.title = "Click to speak";

            if (speakNowIndicator) {
                speakNowIndicator.style.display = "none";
            }

            console.log("🎤 Voice recognition stopped");
        };
    }
}


// ==========================================
// CHAT FUNCTIONALITY
// ==========================================

const sendBtn = document.getElementById("sendBtn");
const fileBtn = document.getElementById("fileBtn");
const fileInput = document.getElementById("fileInput");
const messagesArea = document.getElementById("messages");
const welcomeScreen = document.getElementById("welcomeScreen");
const filePreview = document.getElementById("filePreview");

let selectedFiles = [];

if (fileBtn && fileInput) {
    fileBtn.addEventListener("click", () => {
        fileInput.click();
    });

    fileInput.addEventListener("change", () => {
        selectedFiles = Array.from(fileInput.files);
        displayFilePreview();
    });
}

function displayFilePreview() {
    filePreview.innerHTML = "";

    if (selectedFiles.length === 0) {
        return;
    }

    const previewContainer = document.createElement("div");
    previewContainer.className = "preview-container";

    selectedFiles.forEach((file, index) => {
        const fileItem = document.createElement("div");
        fileItem.className = "file-item";

        const fileName = document.createElement("span");
        fileName.textContent = file.name;

        const removeBtn = document.createElement("button");
        removeBtn.textContent = "✕";
        removeBtn.className = "remove-file-btn";
        removeBtn.addEventListener("click", () => {
            selectedFiles.splice(index, 1);
            displayFilePreview();
            if (selectedFiles.length === 0) {
                fileInput.value = "";
            }
        });

        fileItem.appendChild(fileName);
        fileItem.appendChild(removeBtn);
        previewContainer.appendChild(fileItem);
    });

    filePreview.appendChild(previewContainer);
}

if (sendBtn && questionInput) {
    async function sendMessage() {
        const question = questionInput.value.trim();

        if (!question && selectedFiles.length === 0) {
            alert("Please enter a question or upload a file.");
            return;
        }

        welcomeScreen.style.display = "none";

        const userMessage = document.createElement("div");
        userMessage.className = "message user-message";
        userMessage.textContent = question || "Uploaded " + selectedFiles.length + " file(s)";
        messagesArea.appendChild(userMessage);

        questionInput.value = "";
        questionInput.style.height = "auto";
        sendBtn.disabled = true;
        sendBtn.style.opacity = "0.5";

        const formData = new FormData();
        formData.append("question", question);

        selectedFiles.forEach(file => {
            formData.append("files", file);
        });

        try {
            const response = await fetch("/ask", {
                method: "POST",
                body: formData
            });

            if (!response.ok) {
                throw new Error("Network error: " + response.statusText);
            }

            const data = await response.json();

            selectedFiles = [];
            displayFilePreview();
            fileInput.value = "";

            const botMessage = document.createElement("div");
            botMessage.className = "message bot-message";
            botMessage.textContent = data.answer || "No response received.";
            messagesArea.appendChild(botMessage);

        } catch (error) {
            console.error("Error:", error);

            const errorMessage = document.createElement("div");
            errorMessage.className = "message bot-message error";
            errorMessage.textContent = "Error: Could not get response. Please try again.";
            messagesArea.appendChild(errorMessage);
        } finally {
            sendBtn.disabled = false;
            sendBtn.style.opacity = "1";

            messagesArea.scrollTop = messagesArea.scrollHeight;
        }
    }

    sendBtn.addEventListener("click", sendMessage);

    questionInput.addEventListener("keypress", (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            sendMessage();
        }
    });

    questionInput.addEventListener("input", () => {
        questionInput.style.height = "auto";
        questionInput.style.height = Math.min(questionInput.scrollHeight, 120) + "px";
    });
}

// Sidebar functionality
const menuBtn = document.getElementById("menuBtn");
const closeSidebar = document.getElementById("closeSidebar");
const sidebar = document.getElementById("sidebar");
const newChatBtn = document.getElementById("newChatBtn");

if (menuBtn && sidebar) {
    menuBtn.addEventListener("click", () => {
        sidebar.classList.add("active");
    });
}

if (closeSidebar && sidebar) {
    closeSidebar.addEventListener("click", () => {
        sidebar.classList.remove("active");
    });
}

if (newChatBtn) {
    newChatBtn.addEventListener("click", () => {
        messagesArea.innerHTML = "";
        welcomeScreen.style.display = "flex";
        selectedFiles = [];
        fileInput.value = "";
        displayFilePreview();
        questionInput.value = "";
    });
}

// Suggestion cards
const suggestionCards = document.querySelectorAll(".suggestion-card");
suggestionCards.forEach(card => {
    card.addEventListener("click", () => {
        const question = card.getAttribute("data-question");
        questionInput.value = question;
        questionInput.focus();
        sendBtn.click();
    });
});