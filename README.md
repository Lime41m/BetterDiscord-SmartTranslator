# SmartTranslator 🌐

**SmartTranslator** is a feature-rich, lightweight BetterDiscord plugin designed to translate and stylize your outgoing chat messages on-the-fly using Google Translate, DeepL API, or OpenRouter AI models.

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![BetterDiscord](https://img.shields.io/badge/BetterDiscord-Compatible-green.svg)](https://betterdiscord.app/)

---

## ✨ Key Features

- 🚀 **On-the-Fly Translation (`Alt + T`):** Translate outgoing messages instantly before sending.
- 🎭 **AI Style Rewriting (`Alt + Y`):** Rewrite your messages into different character personas (e.g., Catgirl, Philosophical, or 3 Custom Profiles) without changing the language.
- 🧠 **Context-Aware Translation:** Automatically reads the last 5 chat messages in the channel to provide natural, context-sensitive AI translations and stylizations.
- 🔌 **Multiple Translation Engines:**
  - **Google Translate** (100% Free, no API key required)
  - **DeepL API** (Requires free DeepL API key)
  - **OpenRouter AI** (Access to hundreds of LLMs like Gemma, Llama, DeepSeek)
- 🔒 **Zero Data Retention (ZDR) & Privacy:** Option to enforce routing strictly through OpenRouter providers that guarantee zero data logging.
- ⚡ **Provider Routing & Optimization:** Choose provider priorities on OpenRouter (Price, Speed, or Latency).
- 🔠 **Smart Casing Match:** Automatically preserves your original message capitalization (e.g., lowercase inputs stay lowercase).
- ✂️ **Selection & Full Text Support:** Highlight a specific portion of text to translate/stylize only that part, or leave unselected to transform the entire message.

---

## ⌨️ Hotkeys & Usage

| Hotkey | Action | Description |
| :--- | :--- | :--- |
| **`Alt + T`** | **Translate** | Translates message or selected text into the Target Language. |
| **`Alt + Y`** | **Stylize** | Rewrites message or selected text into the chosen Style Preset using OpenRouter. |

> 💡 **Usage Tip:** For the cleanest replacement without residual text, highlight your message (or press `Ctrl + A`) before triggering `Alt + T` or `Alt + Y`.

---

## ⚙️ Configuration & Settings

1. **Translation Engine:** Choose between Google Translate, DeepL API, or OpenRouter AI.
2. **Target Language:** Two-letter language code (e.g., `EN`, `RU`, `JA`, `DE`).
3. **API Keys:** Fields for DeepL and OpenRouter API keys (stored locally in config).
4. **OpenRouter Model:** Specify your preferred model (Default: `google/gemma-4-31b-it:free`).
5. **OpenRouter Temperature:** Set AI creativity level (`0.1 - 0.2` recommended for strict literal translation).
6. **Provider Priority:** Optimize OpenRouter requests by Price, Throughput, or Latency.
7. **Privacy (ZDR):** Toggle to restrict routing to zero-data-retention providers (*Note: May disable certain free models*).
8. **Translate & Stylize Simultaneously:** Automatically translate AND stylize when pressing `Alt + T`.
9. **Style Presets:** Select between *Catgirl*, *Philosophical*, or configure up to 3 *Custom Profiles*.

---

## 📥 Installation

1. Download `SmartTranslator.plugin.js` from this repository.
2. Open Discord and go to **User Settings** -> **Plugins** (under *BetterDiscord*).
3. Click **Open Plugins Folder**.
4. Move `SmartTranslator.plugin.js` into the plugins directory.
5. Enable **SmartTranslator** in your Discord plugin settings.

---

## 📄 License

Distributed under the **MIT License**. See `LICENSE` for more information.
