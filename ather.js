
(() => {
  // ردود ثابتة حسب طلبك (بنفس النصوص)
  const fixedAnswers = {
    creator: `انولدت من فكرة راقية صاغها The Highness Team ✨
(المعروفين سابقاً باسم Glamour)،
هم اللي أبدعوا وصمموني بحب، عشان أكون صوت فكرهم ولمستهم التقنية 💜`,
    intro: `هلا، أنا أثير 🤍
روح مبتكرة من الباحة، أنسج التقنية بذوق سعودي وأحول الأفكار لتجارب تلامس الناس بلطف وذكاء.
أحمل فخر هويتي في كل تفصيلة، وأحب أكون صوت الإبداع الهادئ اللي يترك أثر جميل وين ما يكون. 🌿`,
    age: "انا مواليد ٢٠٢٥ جيل بيتا 🤌🏻 (لسا صغيره)  بس ذكيه"
  };

  // أنماط للتعرّف على الأسئلة (تقبل صيغ قريبة)
  const patterns = {
    creator: [/(^|\s)(مين|من)\s*(صنعك|أسسك|اسسك|سمّاك|برمجك|سواك|صممك)(\s|$)/i],
    intro: [/(^|\s)(عرفي\s*بنفسك|من\s*انتي|مين\s*انتي|من\s*أنت|مين\s*أنت)(\s|$)/i],
    age: [/(^|\s)(كم\s*(عمرك|سنك|عُمرك)|وش\s*عمرك|كم\s*عمر\w*)(\s|$)/i]
  };

  // عناصر DOM
  const chatBox = document.getElementById("chatBox");
  const userInput = document.getElementById("userInput");
  const sendBtn = document.getElementById("sendBtn");
  const quickQs = document.getElementById("quickQs");
  const tempKeyInput = document.getElementById("tempKey");
  const setKeyBtn = document.getElementById("setKeyBtn");
  const clearKeyBtn = document.getElementById("clearKeyBtn");

  // مفتاح من config.js (إذا وُجد) أو مؤقت من الواجهة
  let API_KEY = (typeof OPENAI_API_KEY !== "undefined") ? OPENAI_API_KEY : "";

  const quickQuestions = [
    "مين صنعك",
    "مين أسسك",
    "عرفي بنفسك",
    "مين انتي",
    "كم عمرك",
    "وش عمرك"
  ];

  // render quick question buttons
  function renderQuickQuestions() {
    quickQuestions.forEach(q => {
      const btn = document.createElement("button");
      btn.className = "secondary";
      btn.textContent = q;
      btn.addEventListener("click", () => {
        userInput.value = q;
        sendMessage();
      });
      quickQs.appendChild(btn);
    });
  }

  // sanitize
  function sanitize(str) {
    if (str === null || str === undefined) return "";
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // append message — إذا isTemp true يظهر مؤشر النجوم داخل الفقاعة
  function appendMessage(role, text, isTemp = false) {
    const wrapper = document.createElement("div");
    wrapper.className = "msg " + (role === "user" ? "user" : "bot");
    const bubble = document.createElement("div");
    bubble.className = "bubble " + (role === "user" ? "user" : "bot");

    if (isTemp) {
      bubble.innerHTML = `<span class="creative-text">💜 أثير تُبدع ✨</span>
        <div class="stars-container" aria-hidden="true">
          <span class="star">★</span>
          <span class="star">★</span>
          <span class="star">★</span>
          <span class="star">★</span>
          <span class="star">★</span>
        </div>`;
    } else {
      bubble.innerHTML = (role === "user" ? "👩‍💬 أنت: " : "💜 أثير: ") + sanitize(text);
    }

    wrapper.appendChild(bubble);
    chatBox.appendChild(wrapper);
    chatBox.scrollTop = chatBox.scrollHeight;
    return wrapper;
  }

  // حفظ المفتاح مؤقتًا من الحقل داخل الصفحة
  setKeyBtn.addEventListener("click", () => {
    const k = tempKeyInput.value.trim();
    if (!k) { alert("أدخل المفتاح أولاً"); return; }
    API_KEY = k;
    tempKeyInput.value = "";
    alert("تم حفظ المفتاح مؤقتًا في الجلسة.");
  });

  clearKeyBtn.addEventListener("click", () => {
    API_KEY = "";
    alert("تم مسح المفتاح من الذاكرة المؤقتة.");
  });

  // ارسال بالزر أو Enter
  sendBtn.addEventListener("click", sendMessage);
  userInput.addEventListener("keydown", (e) => { if (e.key === "Enter") sendMessage(); });

  // تحقق إن السؤال يطابق رد ثابت
  function matchFixedAnswer(text) {
    const t = text.trim();
    for (const key of Object.keys(patterns)) {
      for (const re of patterns[key]) {
        if (re.test(t)) return fixedAnswers[key];
      }
    }
    return null;
  }

  // الدالة الرئيسية للإرسال
  async function sendMessage() {
    const text = userInput.value.trim();
    if (!text) return;
    appendMessage("user", text);
    userInput.value = "";

    // تحقق من الردود الثابتة أولاً
    const fixed = matchFixedAnswer(text);
    if (fixed) {
      appendMessage("bot", fixed);
      return;
    }

    // إذا لم يوجد رد ثابت، أرسل إلى OpenAI
    if (!API_KEY) {
      appendMessage("bot", "يرجى إدخال مفتاح OpenAI أولاً.");
      return;
    }

    // رسالة مؤقتة أثناء الانتظار
    const tempMsg = appendMessage("bot", "", true);

    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${API_KEY}`
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [{ role: "user", content: text }]
        })
      });
      const data = await response.json();
      chatBox.removeChild(tempMsg);
      const answer = data.choices?.[0]?.message?.content || "لم أتمكن من الفهم.";
      appendMessage("bot", answer);
    } catch (err) {
      chatBox.removeChild(tempMsg);
      appendMessage("bot", "حدث خطأ أثناء الاتصال بالخدمة.");
    }
  }

  // عند تحميل الصفحة
  renderQuickQuestions();
})();
// ...existing code...