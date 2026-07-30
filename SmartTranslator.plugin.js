/**
 * @name SmartTranslator
 * @author Lime41m
 * @description Smart BetterDiscord plugin for translating and stylizing outgoing chat messages on-the-fly via Google, DeepL, and OpenRouter AI.
 * @version 1.0.0
 */

module.exports = class SmartTranslator {
    constructor() {
        this.defaultSettings = {
            engine: "google",
            deeplKey: "",
            openRouterKey: "",
            openRouterModel: "google/gemma-4-31b-it:free",
            openRouterTemp: "0.2",
            targetLang: "EN",
            stylePreset: "catgirl",
            customStylePrompt1: "Write like a brutal pirate using sea slang",
            customStylePrompt2: "Write like a stern gigachad, super short and confident",
            customStylePrompt3: "Write like a mad scientist, overcomplicating everything with technical terms",
            openRouterSort: "auto",
            openRouterZdr: false,
            translateAndStylize: false
        };
        this.settings = { ...this.defaultSettings };
    }

    start() {
        this.loadSettings();
        BdApi.UI.showToast("SmartTranslator enabled!", {type: "success"});

        // Store event listener reference for proper cleanup
        this.keyListener = (event) => this.handleKeyDown(event);

        // Listen for keyboard shortcuts globally in Discord
        document.addEventListener("keydown", this.keyListener);
    }

    stop() {
        BdApi.UI.showToast("SmartTranslator disabled!", {type: "error"});

        // Remove listener on disable to avoid memory leaks
        document.removeEventListener("keydown", this.keyListener);
    }

    loadSettings() {
        const loaded = BdApi.Data.load("SmartTranslator", "settings");
        if (loaded) {
            // Safe merge with default settings to prevent undefined properties
            this.settings = { ...this.defaultSettings, ...loaded };
        }
    }

    saveSettings() {
        BdApi.Data.save("SmartTranslator", "settings", this.settings);
    }

    // Safely retrieve the last 5 messages from the active channel for AI context
    getChatContext() {
        try {
            const ChannelStore = BdApi.Webpack.getModule(m => m?.getChannelId) || BdApi.Webpack.getByKeys("getChannelId");
            const channelId = ChannelStore?.getChannelId();
            if (!channelId) return "";

            const MessageStore = BdApi.Webpack.getModule(m => m?.getMessages) || BdApi.Webpack.getByKeys("getMessages");
            const messagesObj = MessageStore?.getMessages(channelId);
            if (!messagesObj) return "";

            const messages = typeof messagesObj.toArray === "function" ? messagesObj.toArray() : Array.from(messagesObj);
            return messages.slice(-5).map(msg => `${msg.author.username}: ${msg.content}`).join("\n");
        } catch (e) {
            console.error("SmartTranslator Context Error:", e);
            return "";
        }
    }

    // Universal style instruction generator for AI with smart language detection
    getStyleInstruction(preset, lang = null, originalText = "") {
        let styleInstruction = "";
        
        // Detect if input text contains Cyrillic characters (without hardcoding language strings)
        const isCyrillicOutput = lang 
            ? lang.toUpperCase() === "RU" 
            : /\p{Script=Cyrillic}/u.test(originalText);
            
        const outputLangName = isCyrillicOutput ? "Russian" : "English";
        const targetLang = lang ? `strictly in ${lang}` : `the same language as the input text (${outputLangName})`;
        
        if (preset === "catgirl") {
            styleInstruction = `Style: An overwhelmingly energetic and cute anime catgirl.
CRITICAL: Do NOT just append emojis or words to the end of the text! Completely rewrite the entire sentence to sound highly emotional, sweet, and adorable.
Active rules:
1. Mix in native anime catgirl sound effects naturally throughout the sentence (like 'nya', 'meow', 'purr' for English).
2. Insert cute Japanese kaomoji (like (≧◡≦), (=^･ω･^=), (o^▽^o), ฅ^•ﻌ•^ฅ) in the middle and at the end of the text.
3. Describe physical cat-like actions (like wiggling tail, twitching ears, purring softly, gazing into eyes) strictly in single asterisks in ${outputLangName}.
4. CRITICAL: Do NOT mix languages! Since the target language is ${outputLangName}, all text and actions inside asterisks must be strictly in ${outputLangName}.
5. Maintain the primary language (${outputLangName}). Make it read like a genuine, cute, and lively speech of a catgirl. Do not change the core meaning, just heavily and beautifully stylize it!`;
        } else if (preset === "philosophical") {
            styleInstruction = `Style: Deep philosophical and metaphysical analysis. Convert the text using these strictly enforced rules:
1. Maximum elevation of register: remove all slang, swearing, and raw emotions. Use formal, academic, and philosophical terms (existential, demiurge, being, futility, asceticism, transcendent, catharsis, subject).
2. Abstraction: translate concrete/technical issues into grand concepts (Game/program/PC -> 'digital being', 'technological space', 'material world'; Developers/creators -> 'demiurgs', 'creators of this reality', 'architects'; Hard boss/lag -> 'insurmountable obstacle', 'imperfection of the system', 'distortion of the laws of the universe'; Delete game/close app -> 'renunciation', 'asceticism', 'exiting the system').
3. Depersonalization: describe personal struggles from a detached, third-person perspective (instead of 'I am angry' -> 'the subject experiences a crisis of being', 'the observer's mind plunges into the abyss').
4. Fatalism & Drama: frame events as inevitable lessons about the futility of existence or finding peace through suffering.
Do not write extra comments. Respond strictly in ${targetLang}.`;
        } else if (preset === "custom1" && this.settings.customStylePrompt1) {
            styleInstruction = `Style: ${this.settings.customStylePrompt1}. Respond strictly in ${targetLang}.`;
        } else if (preset === "custom2" && this.settings.customStylePrompt2) {
            styleInstruction = `Style: ${this.settings.customStylePrompt2}. Respond strictly in ${targetLang}.`;
        } else if (preset === "custom3" && this.settings.customStylePrompt3) {
            styleInstruction = `Style: ${this.settings.customStylePrompt3}. Respond strictly in ${targetLang}.`;
        }
        return styleInstruction;
    }

    getSettingsPanel() {
        this.loadSettings();

        const panel = document.createElement("div");
        panel.style.padding = "20px";
        panel.style.color = "var(--text-normal)";
        panel.style.display = "flex";
        panel.style.flexDirection = "column";
        panel.style.gap = "15px";

        const createSetting = (title, description, inputElement) => {
            const container = document.createElement("div");
            container.style.display = "flex";
            container.style.flexDirection = "column";
            container.style.gap = "5px";
            container.style.marginBottom = "10px";

            const titleEl = document.createElement("strong");
            titleEl.textContent = title;
            titleEl.style.fontSize = "16px";
            titleEl.style.color = "var(--header-primary)";

            const descEl = document.createElement("span");
            descEl.textContent = description;
            descEl.style.fontSize = "14px";
            descEl.style.color = "var(--header-secondary)";

            container.appendChild(titleEl);
            container.appendChild(descEl);
            container.appendChild(inputElement);
            return container;
        };

        const createInput = (type, value, onChange, placeholder = "") => {
            const input = document.createElement("input");
            input.type = type;
            if (placeholder) input.placeholder = placeholder;
            input.style.padding = "8px";
            input.style.borderRadius = "4px";
            input.style.border = "1px solid var(--background-modifier-accent)";
            input.style.background = "var(--input-background)";
            input.style.color = "var(--text-normal)";
            
            if (type === "checkbox") {
                input.checked = !!value;
                input.style.width = "24px";
                input.style.height = "24px";
                input.style.cursor = "pointer";
            } else {
                input.value = value || "";
                input.style.width = "100%";
                input.style.boxSizing = "border-box";
            }
            
            const eventType = type === "checkbox" ? "change" : "input";
            input.addEventListener(eventType, (e) => {
                const val = type === "checkbox" ? e.target.checked : e.target.value;
                onChange(val);
            });
            return input;
        };
        
        const createSelect = (options, value, onChange) => {
            const select = document.createElement("select");
            select.style.padding = "8px";
            select.style.borderRadius = "4px";
            select.style.border = "1px solid var(--background-modifier-accent)";
            select.style.background = "#2f3136";
            select.style.color = "#dcddde";
            select.style.width = "100%";
            select.style.boxSizing = "border-box";
            select.style.cursor = "pointer";

            options.forEach(opt => {
                const option = document.createElement("option");
                option.value = opt.value;
                option.textContent = opt.label;
                option.style.background = "#2f3136";
                option.style.color = "#dcddde";
                if (opt.value === value) option.selected = true;
                select.appendChild(option);
            });

            select.addEventListener("change", (e) => onChange(e.target.value));
            return select;
        };

        // 1. Translation Engine
        panel.appendChild(createSetting(
            "1. Translation Engine (Alt + T)",
            "Select the service to translate your outgoing messages.",
            createSelect([
                { value: "google", label: "Google Translate (Free, no API key required)" },
                { value: "deepl", label: "DeepL API (Requires free API key)" },
                { value: "openrouter", label: "OpenRouter AI (Smart LLM translation)" }
            ], this.settings.engine, val => { this.settings.engine = val; this.saveSettings(); })
        ));

        // 2. Target Language
        panel.appendChild(createSetting(
            "2. Target Language",
            "Language code to translate into when pressing Alt + T. Use two-letter language codes.",
            createInput("text", this.settings.targetLang, val => { this.settings.targetLang = val; this.saveSettings(); }, "e.g. EN, JA, DE, RU")
        ));

        // 3. DeepL Key
        panel.appendChild(createSetting(
            "3. DeepL API Key",
            "Your API key for DeepL Translation service.",
            createInput("password", this.settings.deeplKey, val => { this.settings.deeplKey = val; this.saveSettings(); }, "Enter your DeepL API key")
        ));

        // 4. OpenRouter Key
        panel.appendChild(createSetting(
            "4. OpenRouter API Key",
            "API key for OpenRouter models (required for Alt + Y styling and AI translation).",
            createInput("password", this.settings.openRouterKey, val => { this.settings.openRouterKey = val; this.saveSettings(); }, "sk-or-v1-...")
        ));

        // 5. OpenRouter Model
        panel.appendChild(createSetting(
            "5. OpenRouter Model",
            "Model identifier (e.g., google/gemma-4-31b-it:free or deepseek/deepseek-v4-flash).",
            createInput("text", this.settings.openRouterModel, val => { this.settings.openRouterModel = val; this.saveSettings(); }, "google/gemma-4-31b-it:free")
        ));

        // 6. OpenRouter Temperature
        panel.appendChild(createSetting(
            "6. OpenRouter Temperature (0.0 to 1.0)",
            "Lower temperature (0.1 - 0.2) makes translation strict & literal. Higher (0.7) makes styling creative. Recommended for translation: 0.2.",
            createInput("text", this.settings.openRouterTemp, val => { this.settings.openRouterTemp = val; this.saveSettings(); }, "0.2")
        ));

        // 7. OpenRouter Provider Priority
        panel.appendChild(createSetting(
            "7. OpenRouter Provider Priority",
            "Sorting criteria for OpenRouter providers to optimize requests.",
            createSelect([
                { value: "auto", label: "Automatic (OpenRouter load balancing)" },
                { value: "price", label: "Cheapest (Price) — budget optimization" },
                { value: "throughput", label: "Fastest (Throughput) — generation speed" },
                { value: "latency", label: "Lowest Latency — quick response start" }
            ], this.settings.openRouterSort, val => { this.settings.openRouterSort = val; this.saveSettings(); })
        ));

        // 8. ZDR (Zero Data Retention)
        panel.appendChild(createSetting(
            "8. Privacy: Zero Data Retention (ZDR)",
            "Enforce routing only to OpenRouter providers that guarantee zero data logging. NOTE: Enabling this will disable most free OpenRouter models, as free providers usually require data collection!",
            createInput("checkbox", this.settings.openRouterZdr, val => { this.settings.openRouterZdr = val; this.saveSettings(); })
        ));

        // 9. Translate and Stylize simultaneously
        panel.appendChild(createSetting(
            "9. Translate and Stylize Simultaneously (Alt + T)",
            "Works with OpenRouter! When translating, the text will be translated AND styled simultaneously.",
            createInput("checkbox", this.settings.translateAndStylize, val => { this.settings.translateAndStylize = val; this.saveSettings(); })
        ));

        // 10. Style Preset Selection
        panel.appendChild(createSetting(
            "10. Style Preset for Rewriting (Alt + Y)",
            "Preset character style for rewriting your message.",
            createSelect([
                { value: "catgirl", label: "Catgirl (Cute, sweet, gentle anime style)" },
                { value: "philosophical", label: "Philosophical (Metaphysical deep analysis)" },
                { value: "custom1", label: "Custom Profile 1 (Configured in field 11)" },
                { value: "custom2", label: "Custom Profile 2 (Configured in field 12)" },
                { value: "custom3", label: "Custom Profile 3 (Configured in field 13)" }
            ], this.settings.stylePreset, val => { this.settings.stylePreset = val; this.saveSettings(); })
        ));
        
        // 10. Custom Profile 1
        panel.appendChild(createSetting(
            "10. Custom Profile 1",
            "Prompt for the first custom style character.",
            createInput("text", this.settings.customStylePrompt1, val => { this.settings.customStylePrompt1 = val; this.saveSettings(); }, "e.g. Write like a brutal pirate")
        ));

        // 11. Custom Profile 2
        panel.appendChild(createSetting(
            "11. Custom Profile 2",
            "Prompt for the second custom style character.",
            createInput("text", this.settings.customStylePrompt2, val => { this.settings.customStylePrompt2 = val; this.saveSettings(); }, "e.g. Write like a gigachad")
        ));

        // 12. Custom Profile 3
        panel.appendChild(createSetting(
            "12. Custom Profile 3",
            "Prompt for the third custom style character.",
            createInput("text", this.settings.customStylePrompt3, val => { this.settings.customStylePrompt3 = val; this.saveSettings(); }, "e.g. Write like a mad scientist")
        ));

        return panel;
    }

    async handleKeyDown(event) {
        // Physical keyboard code check (KeyT = T/E, KeyY = Y/N)
        const isAltT = event.altKey && event.code === "KeyT";
        const isAltY = event.altKey && event.code === "KeyY";

        if (isAltT || isAltY) {
            const active = document.activeElement;
            const isTextBox = active && (active.matches('[role="textbox"]') || active.tagName === "TEXTAREA");

            if (isTextBox) {
                event.preventDefault();

                const selection = window.getSelection().toString();
                let textToProcess = "";
                let replaceEntireText = false;
                let fullContent = active.textContent;

                if (selection) {
                    textToProcess = selection;
                } else {
                    textToProcess = fullContent;
                    replaceEntireText = true;
                }

                if (!textToProcess.trim()) return;

                if (isAltT) {
                    BdApi.UI.showToast("Translating...", {type: "info"});
                } else {
                    BdApi.UI.showToast("Stylizing...", {type: "info"});
                }

                // Retrieve chat context (last 5 messages)
                const chatContext = this.getChatContext();

                try {
                    let processedText = "";
                    const lang = this.settings.targetLang || "EN";

                    if (isAltT) {
                        // Translation logic: if auto-stylize is enabled, redirect to OpenRouter
                        if (this.settings.translateAndStylize) {
                            if (!this.settings.openRouterKey) throw new Error("Please enter your OpenRouter API key for translation with stylization!");
                            processedText = await this.translateOpenRouter(
                                textToProcess, 
                                fullContent, 
                                !replaceEntireText, 
                                lang, 
                                this.settings.openRouterKey, 
                                this.settings.openRouterModel,
                                chatContext
                            );
                        } else {
                            // Standard translation by chosen engine
                            if (this.settings.engine === "google") {
                                processedText = await this.translateGoogle(textToProcess, lang);
                            } else if (this.settings.engine === "deepl") {
                                if (!this.settings.deeplKey) throw new Error("DeepL API key is missing!");
                                processedText = await this.translateDeepL(textToProcess, lang, this.settings.deeplKey);
                            } else if (this.settings.engine === "openrouter") {
                                if (!this.settings.openRouterKey) throw new Error("OpenRouter API key is missing!");
                                processedText = await this.translateOpenRouter(
                                    textToProcess, 
                                    fullContent, 
                                    !replaceEntireText, 
                                    lang, 
                                    this.settings.openRouterKey, 
                                    this.settings.openRouterModel,
                                    chatContext
                                );
                            }
                        }
                    } else if (isAltY) {
                        // Stylization without language change (Alt + Y)
                        if (!this.settings.openRouterKey) throw new Error("OpenRouter API key is missing in settings!");
                        processedText = await this.rewriteStyle(
                            textToProcess,
                            fullContent,
                            !replaceEntireText,
                            this.settings.openRouterKey,
                            this.settings.openRouterModel,
                            this.settings.stylePreset,
                            chatContext
                        );
                    }

                    if (!processedText) throw new Error("Received empty response from API.");

                    // Smart case matching: if input started with lowercase, force output to start lowercase
                    const firstChar = textToProcess.trim()[0];
                    const isStartLowercase = firstChar && firstChar === firstChar.toLowerCase() && firstChar !== firstChar.toUpperCase();
                    if (isStartLowercase) {
                        processedText = processedText.charAt(0).toLowerCase() + processedText.slice(1);
                    }

                    // Restore focus to input
                    if (document.activeElement !== active) {
                        active.focus();
                    }

                    if (replaceEntireText) {
                        try {
                            const range = document.createRange();
                            range.selectNodeContents(active);
                            const sel = window.getSelection();
                            sel.removeAllRanges();
                            sel.addRange(range);
                        } catch (e) {
                            document.execCommand("selectAll", false, null);
                        }
                    }
                    
                    // Insert text via beforeinput event for seamless React state update and Ctrl+Z support
                    const insertEvent = new InputEvent("beforeinput", {
                        inputType: "insertText",
                        data: processedText,
                        bubbles: true,
                        cancelable: true
                    });
                    active.dispatchEvent(insertEvent);

                    // Trigger input event to notify Discord UI of state changes
                    const inputEvent = new Event("input", {
                        bubbles: true,
                        cancelable: true
                    });
                    active.dispatchEvent(inputEvent);
                    
                    if (isAltT) {
                        BdApi.UI.showToast("Text translated successfully!", {type: "success"});
                    } else {
                        BdApi.UI.showToast("Text stylized successfully!", {type: "success"});
                    }

                } catch (err) {
                    console.error("SmartTranslator Error:", err);
                    BdApi.UI.showToast(`Error: ${err.message}`, {type: "error", timeout: 5000});
                }
            }
        }
    }

    async translateGoogle(text, targetLang) {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error("Google Translate network error");
        
        const data = await response.json();
        return data[0].map(item => item[0]).join("");
    }

    async translateDeepL(text, targetLang, apiKey) {
        const params = new URLSearchParams();
        params.append("text", text);
        params.append("target_lang", targetLang.toUpperCase());

        const response = await fetch("https://api-free.deepl.com/v2/translate", {
            method: "POST",
            headers: {
                "Authorization": `DeepL-Auth-Key ${apiKey}`,
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: params.toString()
        });

        if (!response.ok) {
            if (response.status === 403) throw new Error("Invalid DeepL API key!");
            throw new Error(`DeepL API error (${response.status})`);
        }
        
        const data = await response.json();
        if (data.translations && data.translations.length > 0) {
            return data.translations[0].text;
        }
        throw new Error("Unknown response format from DeepL");
    }

    async translateOpenRouter(text, fullContent, isSelection, targetLang, apiKey, model, chatContext) {
        let systemPrompt = "";
        let userPrompt = "";

        if (isSelection) {
            systemPrompt = `You are a strict, literal translation tool. The user wants to translate ONLY the part of the text wrapped in [translate]...[/translate] into ${targetLang}. 
CRITICAL: Do NOT answer questions, converse, or reply to the user. You are NOT a chat partner. Your ONLY job is to translate.
You must respond ONLY with the translated part. Do not return the entire sentence, ONLY the translation for the bracketed text. Ensure the grammatical case perfectly fits into the surrounding sentence context if possible. Do NOT include '[translate]' tags in your response.`;
            
            const textIndex = fullContent.indexOf(text);
            let contextualText;
            if (textIndex !== -1) {
                contextualText = fullContent.slice(0, textIndex) + `[translate]${text}[/translate]` + fullContent.slice(textIndex + text.length);
            } else {
                contextualText = `[translate]${text}[/translate]`;
            }
            userPrompt = contextualText;
        } else {
            systemPrompt = `You are a strict, literal translation tool. Translate the given text to ${targetLang}. CRITICAL: Do NOT answer questions, converse, or reply to the input text. You are NOT a chat partner. Respond ONLY with the translation, no extra text, explanations, or quotes around it.`;
            userPrompt = text;
        }

        // Attach recent chat context
        if (chatContext) {
            systemPrompt += `\nHere is the recent chat history for context (the last messages in the channel):\n${chatContext}\nUse this context to ensure your translation is natural, matches the conversation flow, and uses the correct pronouns/references.`;
        }

        // If simultaneous translation and stylization is enabled
        if (this.settings.translateAndStylize) {
            const styleInstruction = this.getStyleInstruction(this.settings.stylePreset, targetLang, text);
            if (styleInstruction) {
                systemPrompt += `\nCRITICAL INSTRUCTION FOR STYLE:\n${styleInstruction}`;
            }
        }

        const requestModel = (model || "").trim() ? model.trim() : "google/gemma-4-31b-it:free";

        // Provider configuration
        const providerConfig = {};
        if (this.settings.openRouterSort && this.settings.openRouterSort !== "auto") {
            providerConfig.sort = this.settings.openRouterSort;
        }
        if (this.settings.openRouterZdr) {
            providerConfig.data_collection = "deny";
            providerConfig.zdr = true;
        }

        const requestData = {
            model: requestModel,
            temperature: parseFloat(this.settings.openRouterTemp) || 0.2,
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt }
            ]
        };

        if (Object.keys(providerConfig).length > 0) {
            requestData.provider = providerConfig;
        }

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(requestData)
        });

        if (!response.ok) {
            let errMsg = `OpenRouter API error (${response.status})`;
            try {
                const errData = await response.json();
                if (errData.error && errData.error.message) errMsg += `: ${errData.error.message}`;
            } catch (e) {}
            throw new Error(errMsg);
        }

        const data = await response.json();
        if (data.choices && data.choices.length > 0) {
            let reply = data.choices[0].message.content.trim();
            reply = reply.replace(/^\[translate\]/i, "").replace(/\[\/translate\]$/i, "").trim();
            return reply;
        }

        throw new Error("Empty response from OpenRouter");
    }

    async rewriteStyle(text, fullContent, isSelection, apiKey, model, preset, chatContext) {
        let systemPrompt = "";
        let userPrompt = "";

        if (isSelection) {
            systemPrompt = `You are an expert text stylizer. The user wants to rewrite ONLY the part of the text wrapped in [rewrite]...[/rewrite].
You must respond ONLY with the rewritten part in the requested style. Do not return the entire sentence, ONLY the styled rewrite for the bracketed text. Keep the original language of the text. Do NOT include '[rewrite]' tags in your response.`;
            
            const textIndex = fullContent.indexOf(text);
            let contextualText;
            if (textIndex !== -1) {
                contextualText = fullContent.slice(0, textIndex) + `[rewrite]${text}[/rewrite]` + fullContent.slice(textIndex + text.length);
            } else {
                contextualText = `[rewrite]${text}[/rewrite]`;
            }
            userPrompt = contextualText;
        } else {
            systemPrompt = `You are an expert text rewriter. Rewrite the given text in the requested style. Do not translate the text if it's in Russian or any other language, keep its original language. Respond ONLY with the rewritten text, no extra text, explanations, or quotes.`;
            userPrompt = text;
        }

        // Attach recent chat context
        if (chatContext) {
            systemPrompt += `\nHere is the recent chat history for context (the last messages in the channel):\n${chatContext}\nUse this context to ensure your styling matches the conversation flow and tone naturally.`;
        }

        // Retrieve style instruction
        const styleInstruction = this.getStyleInstruction(preset, null, text);
        systemPrompt += `\nCRITICAL INSTRUCTION FOR STYLE:\n${styleInstruction}`;

        const requestModel = (model || "").trim() ? model.trim() : "google/gemma-4-31b-it:free";

        // Provider configuration
        const providerConfig = {};
        if (this.settings.openRouterSort && this.settings.openRouterSort !== "auto") {
            providerConfig.sort = this.settings.openRouterSort;
        }
        if (this.settings.openRouterZdr) {
            providerConfig.data_collection = "deny";
            providerConfig.zdr = true;
        }

        const requestData = {
            model: requestModel,
            temperature: parseFloat(this.settings.openRouterTemp) || 0.2,
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt }
            ]
        };

        if (Object.keys(providerConfig).length > 0) {
            requestData.provider = providerConfig;
        }

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(requestData)
        });

        if (!response.ok) {
            let errMsg = `OpenRouter API error (${response.status})`;
            try {
                const errData = await response.json();
                if (errData.error && errData.error.message) errMsg += `: ${errData.error.message}`;
            } catch (e) {}
            throw new Error(errMsg);
        }

        const data = await response.json();
        if (data.choices && data.choices.length > 0) {
            let reply = data.choices[0].message.content.trim();
            reply = reply.replace(/^\[rewrite\]/i, "").replace(/\[\/rewrite\]$/i, "").trim();
            return reply;
        }

        throw new Error("Empty response from OpenRouter");
    }
};