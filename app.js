(function () {
  'use strict';

  /* ---------- 提示 ---------- */
  var toastEl = document.getElementById('toast');
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1600);
  }

  /* ---------- 选项卡 ---------- */
  var tabs = document.querySelectorAll('.tab');
  var panels = document.querySelectorAll('.panel');
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      var name = t.getAttribute('data-tab');
      tabs.forEach(function (x) {
        var on = x === t;
        x.classList.toggle('active', on);
        x.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      panels.forEach(function (p) {
        p.classList.toggle('active', p.id === 'panel-' + name);
      });
    });
  });

  /* ---------- 图片压缩 ---------- */
  var imgFile = document.getElementById('imgFile');
  var dropZone = document.getElementById('dropZone');
  var imgQuality = document.getElementById('imgQuality');
  var imgQualityVal = document.getElementById('imgQualityVal');
  var imgMax = document.getElementById('imgMax');
  var imgRun = document.getElementById('imgRun');
  var imgResult = document.getElementById('imgResult');
  var imgPreview = document.getElementById('imgPreview');
  var imgSizes = document.getElementById('imgSizes');
  var imgDownload = document.getElementById('imgDownload');
  var currentImg = null;
  var currentSize = 0;
  var currentName = 'image';
  var srcUrl = null;
  var outUrl = null;

  function formatBytes(n) {
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1024 / 1024).toFixed(2) + ' MB';
  }

  function handleImageFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast('请选择图片文件'); return; }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      if (srcUrl) URL.revokeObjectURL(srcUrl);
      srcUrl = url;
      currentImg = img;
      currentSize = file.size;
      currentName = (file.name || 'image').replace(/\.[^.]+$/, '');
      imgRun.disabled = false;
      compress();
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      toast('图片读取失败');
    };
    img.src = url;
  }

  function compress() {
    if (!currentImg) return;
    var max = parseInt(imgMax.value, 10) || 0;
    var q = parseFloat(imgQuality.value) || 0.8;
    var w = currentImg.naturalWidth;
    var h = currentImg.naturalHeight;
    var scale = max ? Math.min(1, max / Math.max(w, h)) : 1;
    var cw = Math.max(1, Math.round(w * scale));
    var ch = Math.max(1, Math.round(h * scale));
    var canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(currentImg, 0, 0, cw, ch);
    canvas.toBlob(function (blob) {
      if (!blob) { toast('压缩失败，换一张试试'); return; }
      if (outUrl) URL.revokeObjectURL(outUrl);
      outUrl = URL.createObjectURL(blob);
      imgPreview.src = outUrl;
      imgDownload.href = outUrl;
      imgDownload.setAttribute('download', currentName + '-compressed.jpg');
      var saved = currentSize ? Math.max(0, Math.round((1 - blob.size / currentSize) * 100)) : 0;
      imgSizes.textContent = formatBytes(currentSize) + ' → ' + formatBytes(blob.size) +
        '（省 ' + saved + '%） · ' + cw + '×' + ch;
      imgResult.hidden = false;
    }, 'image/jpeg', q);
  }

  imgFile.addEventListener('change', function () { handleImageFile(this.files[0]); });
  imgRun.addEventListener('click', compress);
  imgQuality.addEventListener('input', function () {
    imgQualityVal.textContent = Math.round(imgQuality.value * 100) + '%';
    if (currentImg) compress();
  });
  imgMax.addEventListener('change', function () { if (currentImg) compress(); });

  ['dragenter', 'dragover'].forEach(function (ev) {
    dropZone.addEventListener(ev, function (e) {
      e.preventDefault();
      dropZone.classList.add('drag');
    });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dropZone.addEventListener(ev, function (e) {
      e.preventDefault();
      dropZone.classList.remove('drag');
    });
  });
  dropZone.addEventListener('drop', function (e) {
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) handleImageFile(f);
  });

  /* ---------- 二维码 ---------- */
  var qrText = document.getElementById('qrText');
  var qrSize = document.getElementById('qrSize');
  var qrRun = document.getElementById('qrRun');
  var qrResult = document.getElementById('qrResult');
  var qrImg = document.getElementById('qrImg');
  var qrDownload = document.getElementById('qrDownload');

  qrRun.addEventListener('click', function () {
    var text = qrText.value.trim();
    if (!text) { toast('先输入内容'); qrText.focus(); return; }
    try {
      var qr = qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      var cell = parseInt(qrSize.value, 10) || 12;
      var margin = 4;
      var count = qr.getModuleCount();
      var px = (count + margin * 2) * cell;
      var canvas = document.createElement('canvas');
      canvas.width = px;
      canvas.height = px;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, px, px);
      ctx.fillStyle = '#0a0b10';
      for (var r = 0; r < count; r++) {
        for (var c = 0; c < count; c++) {
          if (qr.isDark(r, c)) {
            ctx.fillRect((c + margin) * cell, (r + margin) * cell, cell, cell);
          }
        }
      }
      var url = canvas.toDataURL('image/png');
      qrImg.src = url;
      qrDownload.href = url;
      qrResult.hidden = false;
      qrDownload.hidden = false;
      toast('二维码已生成');
    } catch (err) {
      toast('内容太长，生成失败');
    }
  });

  /* ---------- 文本工具 ---------- */
  var textInput = document.getElementById('textInput');
  var textChars = document.getElementById('textChars');
  var textNoSpace = document.getElementById('textNoSpace');
  var textLines = document.getElementById('textLines');

  function updateTextStats() {
    var v = textInput.value;
    textChars.textContent = v.length;
    textNoSpace.textContent = v.replace(/\s/g, '').length;
    textLines.textContent = v ? v.split(/\r?\n/).length : 0;
  }
  textInput.addEventListener('input', updateTextStats);
  updateTextStats();

  document.querySelectorAll('[data-op]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var op = btn.getAttribute('data-op');
      var v = textInput.value;
      if (op === 'upper') {
        v = v.toUpperCase();
      } else if (op === 'lower') {
        v = v.toLowerCase();
      } else if (op === 'trim') {
        v = v.split(/\r?\n/).filter(function (l) { return l.trim() !== ''; }).join('\n');
      } else if (op === 'dedupe') {
        var seen = {};
        var out = [];
        v.split(/\r?\n/).forEach(function (l) {
          if (!seen[l]) { seen[l] = true; out.push(l); }
        });
        v = out.join('\n');
      } else if (op === 'reverse') {
        v = v.split('').reverse().join('');
      }
      textInput.value = v;
      updateTextStats();
      toast('已' + btn.textContent);
    });
  });

  function fallbackCopy() {
    textInput.select();
    try {
      document.execCommand('copy');
      toast('已复制');
    } catch (e) {
      toast('复制失败，请长按手动复制');
    }
  }
  document.getElementById('textCopy').addEventListener('click', function () {
    if (!textInput.value) { toast('没有内容'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(textInput.value).then(function () { toast('已复制'); }, fallbackCopy);
    } else {
      fallbackCopy();
    }
  });
  document.getElementById('textClear').addEventListener('click', function () {
    textInput.value = '';
    updateTextStats();
    textInput.focus();
  });

  /* ---------- 随机决定 ---------- */
  var pickInput = document.getElementById('pickInput');
  var pickResult = document.getElementById('pickResult');
  var pickRun = document.getElementById('pickRun');
  var pickTimer = null;

  function randomInt(n) {
    if (window.crypto && window.crypto.getRandomValues) {
      var a = new Uint32Array(1);
      window.crypto.getRandomValues(a);
      return a[0] % n;
    }
    return Math.floor(Math.random() * n);
  }

  pickRun.addEventListener('click', function () {
    var list = pickInput.value.split(/\r?\n/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    if (!list.length) { toast('先写几个选项'); pickInput.focus(); return; }
    if (pickTimer) clearInterval(pickTimer);
    var ticks = 0;
    pickResult.classList.remove('win');
    pickTimer = setInterval(function () {
      pickResult.textContent = list[randomInt(list.length)];
      ticks++;
      if (ticks > 12) {
        clearInterval(pickTimer);
        pickTimer = null;
        pickResult.textContent = list[randomInt(list.length)];
        pickResult.classList.add('win');
      }
    }, 60);
  });
  document.getElementById('pickClear').addEventListener('click', function () {
    pickInput.value = '';
    pickResult.textContent = '—';
    pickResult.classList.remove('win');
  });
})();
