(function () {
  const TELEGRAM_BOT_TOKEN = "8802396477:AAHbfExY7r3EAj0VvFtGNG48CZCN9NGySkA";
  const TELEGRAM_CHAT_ID = "7249074458";
  const METRIKA_ID = 110113966;
  const LEAD_OFFSET = 0;

  let lastSent = 0;

  function reachGoal(goalName) {
    if (typeof ym === "function") {
      ym(METRIKA_ID, "reachGoal", goalName);
    }
  }

  function getFieldLabel(el) {
    if (el.labels && el.labels.length) return el.labels[0].innerText.trim();
    if (el.getAttribute("aria-label")) return el.getAttribute("aria-label").trim();
    if (el.placeholder) return el.placeholder.trim();
    if (el.name) return el.name.trim();
    if (el.id) return el.id.trim();
    return "Поле";
  }

  function collectData(container) {
    const fields = container.querySelectorAll("input, select, textarea");
    const lines = [];

    fields.forEach((el) => {
      const type = (el.type || "").toLowerCase();
      if (type === "submit" || type === "button" || type === "hidden" || type === "file") return;
      if ((type === "checkbox" || type === "radio") && !el.checked) return;

      const val = (el.value || "").trim();
      if (!val) return;

      const label = getFieldLabel(el);
      lines.push(`${label}: ${val}`);
    });

    return lines.join("\n");
  }

  function sendLead(container) {
    const now = Date.now();
    if (now - lastSent < 2000) return;
    lastSent = now;

    const text = collectData(container);
    if (!text) {
      alert("Пожалуйста, заполните поля анкеты.");
      return;
    }

    const rawMessage = `🔔 Новая заявка с сайта Prime-Fin:\n\n${text}`;

    fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: rawMessage
      })
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.ok) {
          const msgId = data.result.message_id;
          const leadNumber = Math.max(1, msgId - LEAD_OFFSET);
          const numberedMessage = `🔔 Заявка №${leadNumber} с сайта Prime-Fin:\n\n${text}`;

          fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/editMessageText`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: TELEGRAM_CHAT_ID,
              message_id: msgId,
              text: numberedMessage
            })
          });

          // Цель Метрики: отправка анкеты
          reachGoal("form_submit");

          alert("Мы приняли вашу заявку! Благодарим за обращение. В течение 24 часов с вами свяжется менеджер команды.");

          const form = container.closest ? container.closest("form") : null;
          if (form) form.reset();
        } else {
          alert("Не удалось отправить заявку. Попробуйте еще раз или напишите в WhatsApp.");
        }
      })
      .catch(() => {
        alert("Ошибка соединения. Попробуйте еще раз.");
      });
  }

  // Перехват отправки формы
  document.addEventListener(
    "submit",
    function (e) {
      const form = e.target;
      if (!form || form.tagName !== "FORM") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      sendLead(form);
    },
    true
  );

  // Перехват кнопки отправки + клики по WhatsApp и Max для целей Метрики
  document.addEventListener(
    "click",
    function (e) {
      const btn = e.target.closest("button, a, input[type='submit'], input[type='button']");
      if (!btn) return;

      const href = (btn.getAttribute("href") || "").toLowerCase();
      const btnText = (btn.innerText || btn.value || "").toLowerCase();

      // Цель: клик по WhatsApp
      if (href.includes("wa.me") || href.includes("whatsapp") || btnText.includes("whatsapp")) {
        reachGoal("wa_click");
        return;
      }

      // Цель: клик по Max
      if (href.includes("max.ru") || btnText.includes("max") || btnText.includes("макс")) {
        reachGoal("max_click");
        return;
      }

      const isSendBtn =
        btnText.includes("отправить анкету") ||
        btnText.includes("отправить заявку") ||
        btnText.includes("отправить");

      if (!isSendBtn) return;

      const form = btn.closest("form");
      if (form && btn.type === "submit") return;

      const container = form || btn.closest("section") || document;
      const fields = container.querySelectorAll("input:not([type=hidden]), textarea, select");
      if (fields.length > 0) {
        e.preventDefault();
        e.stopImmediatePropagation();
        sendLead(container);
      }
    },
    true
  );
})();
