import { describe, expect, it } from "vitest";
import { linkKind, meta, pageTitle, platformOf, safeImage } from "./preview";

describe("vista previa de enlaces", () => {
  it("solo admite https en dominios de las plataformas", () => {
    expect(platformOf("https://www.youtube.com/watch?v=x")).toBe("youtube");
    expect(platformOf("https://youtu.be/x")).toBe("youtube");
    expect(platformOf("http://youtube.com/x")).toBeNull();
    expect(platformOf("https://youtube.com.evil.example/x")).toBeNull();
    expect(platformOf("https://evilyoutube.com/x")).toBeNull();
    expect(platformOf("https://kick.com@127.0.0.1/x")).toBeNull();
    expect(platformOf("https://kick.com:8443/x")).toBeNull();
  });

  it("descarta imágenes de otros dominios", () => {
    expect(safeImage("https://i.ytimg.com/vi/x/hqdefault.jpg")).not.toBeNull();
    expect(safeImage("https://evil.example/a.png")).toBeNull();
    expect(safeImage(undefined)).toBeNull();
  });

  it("lee y decodifica las etiquetas", () => {
    expect(meta('<meta property="og:title" content="Tom &amp; Jerry (&#064;tj)" />', "og:title")).toBe("Tom & Jerry (@tj)");
    expect(meta("<html></html>", "og:title")).toBeNull();
  });

  it("ignora la pantalla de acceso", () => {
    expect(pageTitle("Iniciar sesión • Instagram")).toBeNull();
    expect(pageTitle("Login • Instagram")).toBeNull();
    expect(pageTitle("Loginova en directo")).toBe("Loginova en directo");
  });

  it("reconoce el tipo de enlace", () => {
    expect(linkKind("https://www.youtube.com/shorts/abc", "youtube")).toBe("Short");
    expect(linkKind("https://open.spotify.com/intl-es/track/abc", "spotify")).toBe("Canción");
    expect(linkKind("https://www.twitch.tv/alguien", "twitch")).toBe("Canal");
  });
});
