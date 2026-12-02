/* Botão "Instalar o app" do OrthoTest. Aparece só no site e muda conforme o aparelho:
   iPhone/iPad -> como adicionar à tela inicial | Android -> baixar o APK (ou instalar pelo Chrome)
   Windows -> instalar pelo Chrome/Edge | outros aparelhos e app já instalado -> nada. */
(function () {
  "use strict";

  function detectar(ua, plataforma, toquesMax) {
    ua = ua || "";
    if (/iPhone|iPad|iPod/i.test(ua) || (plataforma === "MacIntel" && toquesMax > 1)) return "ios";
    if (/Android/i.test(ua)) return "android";
    if (/Windows/i.test(ua)) return "windows";
    return null;
  }

  // No iPhone o navegador muda onde fica o botão de compartilhar.
  function navegadorIOS(ua) {
    ua = ua || "";
    if (/CriOS/i.test(ua)) return "chrome";
    if (/EdgiOS/i.test(ua)) return "edge";
    if (/FxiOS/i.test(ua)) return "firefox";
    return "safari";
  }

  function passosIOS(nav) {
    if (nav === "chrome") return [
      "Toque no botão Compartilhar do Chrome (quadrado com a seta para cima, na barra de endereço).",
      "Role a lista e toque em \"Adicionar à Tela de Início\".",
      "Toque em \"Adicionar\". O ícone do OrthoTest aparece na tela inicial.",
      "Se a opção não aparecer, abra este site no Safari e repita."
    ];
    if (nav === "safari") return [
      "Toque no botão Compartilhar (quadrado com a seta para cima).",
      "Role e toque em \"Adicionar à Tela de Início\".",
      "Toque em \"Adicionar\". O ícone do OrthoTest aparece na tela inicial."
    ];
    return [
      "Toque no botão Compartilhar ou no menu (⋯) do navegador.",
      "Procure \"Adicionar à Tela de Início\" e confirme.",
      "Se não houver essa opção, abra este site no Safari e repita."
    ];
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { detectar: detectar, navegadorIOS: navegadorIOS, passosIOS: passosIOS };
    return;
  }

  var SO = detectar(navigator.userAgent, navigator.platform, navigator.maxTouchPoints || 0);
  var jaInstalado = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  if (!SO || jaInstalado) return;

  var CHAVE = "orthotest_instalar_fechado";
  try { if (localStorage.getItem(CHAVE) === "1") return; } catch (e) {}

  var promptPWA = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); promptPWA = e; });
  window.addEventListener("appinstalled", function () { removerTudo(); });

  var barra, modal;

  function el(tag, estilo, texto) {
    var n = document.createElement(tag);
    if (estilo) n.style.cssText = estilo;
    if (texto) n.textContent = texto;
    return n;
  }
  function removerTudo() {
    if (barra && barra.parentNode) barra.parentNode.removeChild(barra);
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
  }
  function mostrarModal(titulo, passos) {
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    modal = el("div", "position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:2147483647;display:flex;align-items:flex-end;justify-content:center;font-family:Roboto,Arial,sans-serif");
    var caixa = el("div", "background:#fff;color:#14202e;width:100%;max-width:480px;border-radius:20px 20px 0 0;padding:22px 22px 28px;box-shadow:0 -4px 24px rgba(0,0,0,.25)");
    caixa.appendChild(el("div", "font-size:18px;font-weight:700;margin-bottom:12px", titulo));
    var ol = el("ol", "margin:0 0 16px 20px;padding:0;line-height:1.7;font-size:15px");
    passos.forEach(function (p) { ol.appendChild(el("li", "", p)); });
    caixa.appendChild(ol);
    var ok = el("button", "width:100%;border:0;border-radius:24px;background:#1557b0;color:#fff;font-size:15px;font-weight:700;padding:12px;cursor:pointer", "Entendi");
    ok.onclick = function () { modal.parentNode.removeChild(modal); };
    caixa.appendChild(ok);
    modal.appendChild(caixa);
    modal.onclick = function (e) { if (e.target === modal) modal.parentNode.removeChild(modal); };
    document.body.appendChild(modal);
  }

  function pwa(textoFallback) {
    if (promptPWA) {
      promptPWA.prompt();
      promptPWA.userChoice.then(function () { promptPWA = null; });
    } else {
      mostrarModal("Instalar o app", textoFallback);
    }
  }

  function acao(apkUrl) {
    if (SO === "ios") {
      return mostrarModal("Adicionar à tela inicial", passosIOS(navegadorIOS(navigator.userAgent)));
    }
    if (SO === "android") {
      if (apkUrl) { window.location.href = apkUrl; return; }
      return pwa(["Abra este site no Chrome.", "Toque nos três pontos (⋮) no canto.",
                  "Toque em \"Instalar app\" ou \"Adicionar à tela inicial\"."]);
    }
    return pwa(["Abra este site no Chrome ou no Edge.",
                "Clique no ícone de instalar na barra de endereço (ou no menu ⋮ → \"Instalar OrthoTest\").",
                "Confirme em \"Instalar\"."]);
  }

  function criarBarra(apkUrl) {
    var rotulo = SO === "ios" ? "Adicionar à tela inicial" :
                 SO === "android" ? (apkUrl ? "Baixar o app (Android)" : "Instalar o app") : "Instalar no Windows";
    barra = el("div", "position:fixed;right:12px;bottom:12px;z-index:2147483646;display:flex;align-items:center;gap:6px;" +
                      "background:#1557b0;border-radius:28px;box-shadow:0 4px 14px rgba(0,0,0,.3);font-family:Roboto,Arial,sans-serif");
    var b = el("button", "border:0;background:transparent;color:#fff;font-size:14px;font-weight:700;padding:12px 6px 12px 18px;cursor:pointer", "⬇ " + rotulo);
    b.onclick = function () { acao(apkUrl); };
    var x = el("button", "border:0;background:transparent;color:#fff;font-size:18px;padding:8px 14px 8px 4px;cursor:pointer;opacity:.85", "×");
    x.setAttribute("aria-label", "Fechar");
    x.onclick = function () { try { localStorage.setItem(CHAVE, "1"); } catch (e) {} removerTudo(); };
    barra.appendChild(b); barra.appendChild(x);
    document.body.appendChild(barra);
  }

  function iniciar() {
    if (SO !== "android") return criarBarra("");
    // Android: usa o APK se já foi gerado (instalar_config.json é escrito no build do site).
    fetch("instalar_config.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .catch(function () { return {}; })
      .then(function (c) { criarBarra((c && c.apk_url) || ""); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
