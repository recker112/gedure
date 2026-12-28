import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import MarkdownView from "./MarkdownView";
import { isSafeUrl } from "./markdownUtils";

const renderMarkdown = (content) =>
  render(
    <MemoryRouter>
      <MarkdownView content={content} />
    </MemoryRouter>,
  );

describe("MarkdownView", () => {
  test("isSafeUrl permite http, https y rutas relativas internas y bloquea esquemas peligrosos", () => {
    expect(isSafeUrl("https://ejemplo.edu.ve/guia")).toBe(true);
    expect(isSafeUrl("http://ejemplo.edu.ve")).toBe(true);
    expect(isSafeUrl("/noticias/inicio")).toBe(true);
    expect(isSafeUrl("//evil.test/phish")).toBe(false);
    expect(isSafeUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeUrl("vbscript:msgbox(1)")).toBe(false);
    expect(isSafeUrl("")).toBe(false);
    expect(isSafeUrl(null)).toBe(false);
  });

  test("renderiza encabezados, formato en línea, listas y citas", () => {
    renderMarkdown(
      [
        "## Titular principal",
        "### Subtema",
        "Un párrafo con **negrita**, *cursiva* y `código`.",
        "",
        "> Cita institucional",
        "",
        "- Primer punto",
        "- Segundo punto",
        "",
        "1. Paso uno",
        "2. Paso dos",
      ].join("\n"),
    );

    expect(screen.getByRole("heading", { level: 2, name: "Titular principal" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Subtema" })).toBeInTheDocument();
    expect(screen.getByText("negrita").tagName).toBe("STRONG");
    expect(screen.getByText("cursiva").tagName).toBe("EM");
    expect(screen.getByText("código").tagName).toBe("CODE");
    expect(screen.getByText("Cita institucional").closest("blockquote")).toBeInTheDocument();
    expect(screen.getByText("Primer punto").closest("ul")).toBeInTheDocument();
    expect(screen.getByText("Paso uno").closest("ol")).toBeInTheDocument();
  });

  test("permite enlaces seguros, bloquea URLs peligrosas y escapa HTML crudo", () => {
    renderMarkdown(
      [
        "Ver [noticias](/noticias) o [sitio](https://lacandelaria.edu.ve).",
        "Intento [malo](javascript:alert(1)), [datos](data:text/html,hi) y [proto](//evil.test).",
        "<script>alert('xss')</script>",
      ].join("\n\n"),
    );

    const internal = screen.getByRole("link", { name: "noticias" });
    expect(internal).toHaveAttribute("href", "/noticias");

    const external = screen.getByRole("link", { name: "sitio" });
    expect(external).toHaveAttribute("href", "https://lacandelaria.edu.ve");
    expect(external).toHaveAttribute("rel", "noopener noreferrer");

    expect(screen.queryByRole("link", { name: "malo" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "datos" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "proto" })).not.toBeInTheDocument();
    expect(screen.getByText(/malo/)).toBeInTheDocument();
    expect(screen.getByText("<script>alert('xss')</script>")).toBeInTheDocument();
  });
});
