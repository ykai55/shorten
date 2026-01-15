import React, { useRef, useState } from "react";
import QRCode from "qrcode";

export default function App() {
  const [longUrl, setLongUrl] = useState("");
  const [shortUrl, setShortUrl] = useState("");
  const [qrSrc, setQrSrc] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [copyLabel, setCopyLabel] = useState("复制");
  const resultInputRef = useRef(null);
  const copyTimeoutRef = useRef(null);

  const setError = (message) => {
    setErrorMessage(message);
  };

  const resetResult = () => {
    setShortUrl("");
    setQrSrc("");
  };

  const generateQr = async (url) => {
    try {
      const dataUrl = await QRCode.toDataURL(url, {
        width: 220,
        margin: 1,
      });
      setQrSrc(dataUrl);
    } catch (error) {
      setQrSrc("");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const url = longUrl.trim();

    if (!url) {
      setError("请输入要缩短的链接。");
      resetResult();
      return;
    }

    setError("");
    setIsLoading(true);
    resetResult();

    try {
      const response = await fetch("/api/shorten", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const message = errorData.error || "无法缩短该链接。";
        throw new Error(message);
      }

      const data = await response.json();

      if (!data.shortUrl) {
        throw new Error("服务器未返回短链接。");
      }

      setShortUrl(data.shortUrl);
      await generateQr(data.shortUrl);
    } catch (error) {
      setError(error.message || "出了点问题，请重试。");
      resetResult();
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!shortUrl) return;

    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopyLabel("已复制");
    } catch (error) {
      if (resultInputRef.current) {
        resultInputRef.current.select();
      }
      document.execCommand("copy");
      setCopyLabel("已复制");
    }

    if (copyTimeoutRef.current) {
      clearTimeout(copyTimeoutRef.current);
    }

    copyTimeoutRef.current = window.setTimeout(() => {
      setCopyLabel("复制");
    }, 1800);
  };

  return (
    <>
      <div className="backdrop" aria-hidden="true"></div>
      <main className="page">
        <header className="intro">
          <p className="eyebrow">极简工具</p>
          <h1>把长链接变得更优雅。</h1>
          <p className="lede">
            一款安静、专注的短链接工具，让界面保持克制，可分享的链接尽在你手中。
          </p>
        </header>

        <section className="card">
          <form id="shorten-form" className="form" noValidate onSubmit={handleSubmit}>
            <label htmlFor="long-url">粘贴长链接</label>
            <div className="field">
              <input
                type="url"
                id="long-url"
                name="url"
                placeholder="https://example.com/article/你的名字"
                autoComplete="url"
                required
                value={longUrl}
                onChange={(event) => setLongUrl(event.target.value)}
              />
              <button id="shorten-button" type="submit" disabled={isLoading}>
                {isLoading ? "正在缩短..." : "缩短"}
              </button>
            </div>
            <p className="hint">我们只保存链接本身，不存其他信息。</p>
          </form>

          <section
            id="result"
            className="result"
            aria-live="polite"
            hidden={!shortUrl}
          >
            <label htmlFor="short-url">短链接</label>
            <div className="field">
              <input id="short-url" type="text" readOnly value={shortUrl} ref={resultInputRef} />
              <button id="copy-button" type="button" onClick={handleCopy}>
                {copyLabel}
              </button>
            </div>
            <p className="success">可以分享了。</p>
            <div className="qr-block">
              <p className="qr-label">二维码预览</p>
              <div className="qr-frame">
                <img
                  src={qrSrc || ""}
                  alt={shortUrl ? `短链接二维码：${shortUrl}` : "短链接二维码预览"}
                />
              </div>
              <p className="qr-helper">使用手机扫码即可打开短链接。</p>
            </div>
          </section>

          <section id="error" className="error" role="alert" hidden={!errorMessage}>
            {errorMessage}
          </section>
        </section>

        <footer className="meta">
          <span>为清晰而设计。</span>
          <span>由你的链接驱动。</span>
        </footer>
      </main>
    </>
  );
}
