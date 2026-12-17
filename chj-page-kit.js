/* CHJ Page Kit — common browser helpers, compatibility release 1.1.0. */
  window.CHJPageKit = window.CHJPageKit || (function(){
    function text(value){ return value == null ? "" : String(value); }
    function $(id, root){
      var scope = root || document;
      var key = text(id);
      if(typeof scope.getElementById === "function") return scope.getElementById(key);
      if(typeof scope.querySelectorAll !== "function") return null;
      var nodes = scope.querySelectorAll("[id]");
      for(var i = 0; i < nodes.length; i++){
        if(nodes[i].id === key) return nodes[i];
      }
      return null;
    }
    function escapeHtml(str){
      return text(str).replace(/[&<>"']/g, function(m){
        return { "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m];
      });
    }
    function norm(str){ return text(str).toLowerCase().trim(); }
    function splitLangText(raw){
      var parts = text(raw).split("|").map(function(x){ return x.trim(); }).filter(Boolean);
      if(parts.length >= 2){ return { ko:parts[0], en:parts.slice(1).join(" | ") }; }
      var one = text(raw).trim();
      return { ko:one, en:one };
    }
    function pickLang(obj, lang){
      if(!obj) return "";
      if(typeof obj === "string") return obj;
      return obj[lang] || obj.ko || obj.en || obj.base || "";
    }
    function formatDate(iso, locale){
      if(iso == null || (typeof iso === "string" && !iso.trim())) return "";
      try{
        var d = new Date(iso);
        if(isNaN(d)) return "";
        return d.toLocaleDateString(locale || "ko-KR", { year:"numeric", month:"2-digit", day:"2-digit" });
      }catch(e){ return ""; }
    }
    function buildLangSwitch(host, langs, current, onChange){
      if(!host) return;
      var active = text(current);
      host.innerHTML = (langs || []).map(function(item){
        var selected = text(item.value) === active;
        return '<button class="chj-chip' + (selected ? ' is-active' : '') + '" aria-pressed="' + selected + '" data-lang="' + escapeHtml(item.value) + '" type="button">' + escapeHtml(item.label) + '</button>';
      }).join("");
      host.onclick = function(e){
        var btn = e.target && e.target.closest ? e.target.closest("[data-lang]") : null;
        if(!btn || !host.contains(btn)) return;
        var next = btn.getAttribute("data-lang");
        Array.prototype.forEach.call(host.querySelectorAll("[data-lang]"), function(node){
          var selected = node.getAttribute("data-lang") === next;
          node.classList.toggle("is-active", selected);
          node.setAttribute("aria-pressed", String(selected));
        });
        if(typeof onChange === "function") onChange(next);
      };
    }

    var modalBindings = new WeakMap();
    var modalStack = [];
    var originalBodyOverflow = "";
    function safeFocus(node){
      if(node && node.isConnected !== false && typeof node.focus === "function"){
        try{ node.focus({preventScroll:true}); }catch(e){ node.focus(); }
      }
    }
    function bindModal(cfg){
      cfg = cfg || {};
      var root = cfg.root;
      if(!root) return { open:function(){}, close:function(){}, destroy:function(){} };
      var previous = modalBindings.get(root);
      if(previous) previous.destroy();
      var buttons = Array.prototype.filter.call(cfg.closeButtons || [], Boolean);
      var opener = null, destroyed = false;

      function close(){
        if(destroyed) return;
        var index = modalStack.indexOf(api);
        var wasOpen = root.classList.contains("is-open");
        var wasTop = index === modalStack.length - 1;
        root.classList.remove("is-open");
        root.setAttribute("aria-hidden", "true");
        if(index !== -1){
          modalStack.splice(index, 1);
          if(!modalStack.length) document.body.style.overflow = originalBodyOverflow;
        }
        if(wasOpen && typeof cfg.onClose === "function") cfg.onClose();
        if(wasOpen && wasTop) safeFocus(opener);
        opener = null;
      }
      function open(){
        if(destroyed || modalStack.indexOf(api) !== -1) return;
        opener = document.activeElement;
        if(!modalStack.length) originalBodyOverflow = document.body.style.overflow;
        modalStack.push(api);
        root.classList.add("is-open");
        root.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
        safeFocus(buttons[0]);
      }
      function keydown(e){
        if(e.key === "Escape" && !e.defaultPrevented && modalStack[modalStack.length - 1] === api){
          e.preventDefault();
          close();
        }
      }
      function destroy(){
        if(destroyed) return;
        if(modalStack.indexOf(api) !== -1) close();
        destroyed = true;
        buttons.forEach(function(node){ node.removeEventListener("click", close); });
        if(cfg.backdrop) cfg.backdrop.removeEventListener("click", close);
        document.removeEventListener("keydown", keydown);
        if(modalBindings.get(root) === api) modalBindings.delete(root);
      }

      var api = { open:open, close:close, destroy:destroy };
      buttons.forEach(function(node){ node.addEventListener("click", close); });
      if(cfg.backdrop) cfg.backdrop.addEventListener("click", close);
      document.addEventListener("keydown", keydown);
      modalBindings.set(root, api);
      return api;
    }
    function feedUrl(label, max, start){
      var q = [ "alt=json", "max-results=" + (max || 50) ];
      if(start) q.push("start-index=" + start);
      return location.origin + "/feeds/posts/default/-/" + encodeURIComponent(label) + "?" + q.join("&");
    }
    function getYouTubeRef(html){
      var source = text(html).replace(/&(?:amp|#0*38|#x0*26);/gi, "&")
        .replace(/&quot;|&#0*34;|&#x0*22;/gi, '"')
        .replace(/&apos;|&#0*39;|&#x0*27;/gi, "'");
      var pattern = /(?:^|[\s"'(<=>])((?:https?:\/\/|\/\/)?(?:www\.|m\.|music\.)?(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\/[^\s"'<>]+)/gi;
      var match, firstVideo = null, firstPlaylist = null;
      while((match = pattern.exec(source)) !== null){
        var candidate = match[1].replace(/[),.]+$/, "");
        if(candidate.indexOf("//") === 0) candidate = "https:" + candidate;
        else if(!/^https?:\/\//i.test(candidate)) candidate = "https://" + candidate;
        try{
          var url = new URL(candidate);
          var host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
          if(["youtube.com", "youtube-nocookie.com", "youtu.be"].indexOf(host) === -1) continue;
          var path = url.pathname.split("/").filter(Boolean);
          var video = url.searchParams.get("v");
          if(host === "youtu.be") video = path[0];
          else if(["embed","shorts","live","v"].indexOf(path[0]) !== -1) video = path[1];
          else if(path[0] !== "watch") video = null;
          if(!/^[A-Za-z0-9_-]{11}$/.test(video || "")) video = null;
          if(video && !firstVideo) firstVideo = video;
          var list = url.searchParams.get("list");
          if(!firstPlaylist && /^[A-Za-z0-9_-]{10,}$/.test(list || "")){
            firstPlaylist = {kind:"playlist", id:list, seedVideo:video};
          }
        }catch(e){}
      }
      if(firstPlaylist){
        if(!firstPlaylist.seedVideo) firstPlaylist.seedVideo = firstVideo;
        return firstPlaylist;
      }
      return firstVideo ? {kind:"video", id:firstVideo, seedVideo:firstVideo} : null;
    }
    function toLargeBloggerImage(url){
      var value = text(url);
      var suffixIndex = value.search(/[?#]/);
      var base = suffixIndex < 0 ? value : value.slice(0, suffixIndex);
      var suffix = suffixIndex < 0 ? "" : value.slice(suffixIndex);
      return base.replace(/\/(?:s\d+|w\d+(?:-h\d+)?|h\d+)(?:-[a-z0-9]+)*\//i, "/s1600/")
        .replace(/=(?:s\d+|w\d+(?:-h\d+)?|h\d+)(?:-[a-z0-9]+)*$/i, "=s1600") + suffix;
    }
    function decodeHtml(str){
      var ta = document.createElement("textarea");
      ta.innerHTML = text(str);
      return ta.value;
    }
    function stripHtml(html){
      return decodeHtml(html || "").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
    }
    return {
      version:"1.1.0",
      $:$,
      escapeHtml:escapeHtml,
      norm:norm,
      splitLangText:splitLangText,
      pickLang:pickLang,
      formatDate:formatDate,
      buildLangSwitch:buildLangSwitch,
      bindModal:bindModal,
      feedUrl:feedUrl,
      getYouTubeRef:getYouTubeRef,
      toLargeBloggerImage:toLargeBloggerImage,
      decodeHtml:decodeHtml,
      stripHtml:stripHtml
    };
  })();
