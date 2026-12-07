const form = document.querySelector("#briefForm");
const resultPanel = document.querySelector("#resultPanel");
const resultText = document.querySelector("#resultText");
const toast = document.querySelector("#toast");
const progressText = document.querySelector("#progressText");
const progressFill = document.querySelector("#progressFill");
const progressHint = document.querySelector("#progressHint");
const topic = document.querySelector("#topic");
const topicError = document.querySelector("#topicError");

const storageKey = "ai-ppt-brief-v1";
let toastTimer;

const progressFields = [
  "topic",
  "purpose",
  "audience",
  "audienceSize",
  "duration",
  "slideCount",
  "materials",
  "references",
  "styles",
  "colors",
  "fonts",
  "animation",
];

function selectedValues(name) {
  return [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(
    (input) => input.value,
  );
}

function fieldHasValue(name) {
  const element = form.elements.namedItem(name);
  if (!element) return false;

  if (element instanceof RadioNodeList) {
    return Boolean(element.value);
  }

  if (element instanceof HTMLInputElement && element.type === "checkbox") {
    return selectedValues(name).length > 0;
  }

  return Boolean(element.value.trim());
}

function updateProgress() {
  const completed = progressFields.filter(fieldHasValue).length;
  const percentage = (completed / progressFields.length) * 100;
  progressText.textContent = `${completed} / ${progressFields.length}`;
  progressFill.style.width = `${percentage}%`;

  if (completed === 0) {
    progressHint.textContent = "从一个具体主题开始。";
  } else if (completed < 4) {
    progressHint.textContent = "方向正在变清楚。";
  } else if (completed < 8) {
    progressHint.textContent = "已经能看出这份 PPT 的轮廓。";
  } else if (completed < 12) {
    progressHint.textContent = "快完成了，再补充视觉偏好。";
  } else {
    progressHint.textContent = "信息齐全，可以生成简报。";
  }
}

function saveForm() {
  const data = {};
  for (const [key, value] of new FormData(form).entries()) {
    if (data[key] === undefined) {
      data[key] = value;
    } else if (Array.isArray(data[key])) {
      data[key].push(value);
    } else {
      data[key] = [data[key], value];
    }
  }
  localStorage.setItem(storageKey, JSON.stringify(data));
}

function restoreForm() {
  const saved = localStorage.getItem(storageKey);
  if (!saved) return;

  try {
    const data = JSON.parse(saved);
    for (const [name, savedValue] of Object.entries(data)) {
      const values = Array.isArray(savedValue) ? savedValue : [savedValue];
      const elements = [...document.querySelectorAll(`[name="${name}"]`)];
      for (const element of elements) {
        if (element.type === "checkbox" || element.type === "radio") {
          element.checked = values.includes(element.value);
        } else {
          element.value = savedValue;
        }
      }
    }
    updateProgress();
  } catch {
    localStorage.removeItem(storageKey);
  }
}

function formatList(values, fallback = "未填写") {
  return values.length ? values.join("、") : fallback;
}

function formatText(value, fallback = "未填写") {
  const cleanValue = value?.trim();
  return cleanValue || fallback;
}

function appendOther(baseValues, otherValue) {
  const values = [...baseValues];
  const cleanOther = otherValue?.trim();
  if (cleanOther) values.push(cleanOther);
  return values;
}

function makeBrief() {
  const purpose = appendOther(selectedValues("purpose"), form.elements.purposeOther.value);
  const materials = appendOther(selectedValues("materials"), form.elements.materialsOther.value);
  const references = appendOther(
    selectedValues("references"),
    form.elements.referencesOther.value,
  );

  return [
    "【AI PPT 创作需求问卷】",
    "",
    "一、基本信息",
    `1. PPT 主题：${formatText(topic.value)}`,
    `2. 使用目的：${formatList(purpose)}`,
    `3. 目标观众：${formatText(form.elements.audience.value)}`,
    `4. 观众人数：${formatText(form.elements.audienceSize.value)}`,
    "",
    "二、内容与体量",
    `5. 演讲时长：${formatText(form.elements.duration.value)}`,
    `6. 希望页数（不包含封面、目录、致谢等过渡性页面）：${formatText(form.elements.slideCount.value)}`,
    `7. 可提供内容：${formatList(materials, "暂无现成材料，由你根据主题补充")}`,
    "",
    "三、视觉与制作要求",
    `8. 模板与设计参考：${formatList(references, "无，由你设计")}`,
    `9. 想要的风格：${formatList(selectedValues("styles"), "由你决定")}`,
    `10. 配色偏好/禁止使用的颜色：${formatText(form.elements.colors.value, "无，由你决定")}`,
    `11. 字体要求：${formatText(form.elements.fonts.value, "无，由你决定")}`,
    `12. 动画要求：${formatList(selectedValues("animation"))}`,
    "",
    "四、补充要求",
    `13. 其他说明：${formatText(form.elements.notes.value, "无")}`,
    "",
    "请根据以上信息完成 PPT；如有关键信息不确定，请先向我确认。",
  ].join("\n");
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 1800);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast("已复制，可直接粘贴");
  } catch {
    resultText.focus();
    resultText.select();
    document.execCommand("copy");
    showToast("已复制，可直接粘贴");
  }
}

function clearValidation() {
  topic.removeAttribute("aria-invalid");
  topicError.textContent = "";
  document.querySelector("#q1").classList.remove("has-error");
}

form.addEventListener("input", () => {
  updateProgress();
  saveForm();
  if (topic.value.trim()) clearValidation();
});

form.addEventListener("change", (event) => {
  const changed = event.target;
  if (
    changed.matches('input[type="checkbox"][data-exclusive-group]') &&
    changed.checked
  ) {
    const group = changed.dataset.exclusiveGroup;
    document
      .querySelectorAll(`input[name="${group}"]:not([data-exclusive-group])`)
      .forEach((input) => {
        input.checked = false;
      });
  }

  if (
    changed.matches('input[type="checkbox"]') &&
    !changed.matches("[data-exclusive-group]")
  ) {
    const group = changed.name;
    document
      .querySelectorAll(`input[name="${group}"][data-exclusive-group]`)
      .forEach((input) => {
        input.checked = false;
      });
  }

  updateProgress();
  saveForm();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearValidation();

  if (!topic.value.trim()) {
    topic.setAttribute("aria-invalid", "true");
    topicError.textContent = "请先填写 PPT 主题，再生成文本。";
    document.querySelector("#q1").classList.add("has-error");
    topic.focus();
    topic.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  saveForm();
  resultText.value = makeBrief();
  resultPanel.hidden = false;
  form.hidden = true;
  resultPanel.scrollIntoView({ behavior: "smooth", block: "start" });
});

document.querySelectorAll("[data-fill]").forEach((button) => {
  button.addEventListener("click", () => {
    const field = document.querySelector(`#${button.dataset.fill}`);
    field.value = button.dataset.value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.focus();
  });
});

document.querySelector("#copyResult").addEventListener("click", () => {
  copyText(resultText.value);
});

document.querySelector("#downloadResult").addEventListener("click", () => {
  const blob = new Blob([resultText.value], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "AI-PPT需求问卷.txt";
  link.click();
  URL.revokeObjectURL(url);
  showToast("TXT 已下载");
});

document.querySelector("#backToForm").addEventListener("click", () => {
  resultPanel.hidden = true;
  form.hidden = false;
  form.querySelector("fieldset:last-of-type").scrollIntoView({
    behavior: "smooth",
    block: "center",
  });
});

function resetAll() {
  if (!window.confirm("确定清空所有已填写内容吗？")) return;
  form.reset();
  localStorage.removeItem(storageKey);
  resultText.value = "";
  resultPanel.hidden = true;
  form.hidden = false;
  clearValidation();
  updateProgress();
  topic.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
  showToast("已清空");
}

document.querySelector("#clearForm").addEventListener("click", resetAll);
document.querySelector("#startOver").addEventListener("click", resetAll);

restoreForm();
updateProgress();
