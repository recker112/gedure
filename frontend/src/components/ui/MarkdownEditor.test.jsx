import { useState } from "react";
import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import MarkdownEditor from "./MarkdownEditor";

function ControlledEditor({ initial = "", imageHint = null }) {
  const [value, setValue] = useState(initial);
  return (
    <MemoryRouter>
      <MarkdownEditor value={value} onChange={setValue} label="Contenido" imageHint={imageHint} />
    </MemoryRouter>
  );
}

describe("MarkdownEditor", () => {
  test("inserta y envuelve formato desde la barra de herramientas", async () => {
    const user = userEvent.setup();
    render(<ControlledEditor initial="Aviso" />);

    const input = screen.getByLabelText("Contenido");
    input.focus();
    input.setSelectionRange(0, 5);

    await user.click(screen.getByRole("button", { name: "Negrita" }));
    expect(input).toHaveValue("**Aviso**");

    await user.click(screen.getByRole("button", { name: "Encabezado" }));
    expect(input).toHaveValue("## **Aviso**");

    await user.click(screen.getByRole("button", { name: "Enlace" }));
    expect(input).toHaveValue("[## **Aviso**](https://ejemplo.com)");
  });

  test("despliega la guía de formato indicando qué sí y qué no se admite", async () => {
    const user = userEvent.setup();
    render(
      <ControlledEditor imageHint="Para añadir fotos usa la sección Portada y galería." />,
    );

    expect(screen.queryByText("Qué no se admite")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Guía de formato" }));

    expect(await screen.findByText("Qué puedes usar")).toBeInTheDocument();
    expect(screen.getByText("Qué no se admite")).toBeInTheDocument();
    expect(screen.getByText(/No se permite código HTML/i)).toBeInTheDocument();
    expect(screen.getByText("Para añadir fotos usa la sección Portada y galería.")).toBeInTheDocument();
  });

  test("previsualiza el contenido con MarkdownView al cambiar de pestaña", async () => {
    const user = userEvent.setup();
    render(<ControlledEditor initial={"## Jornada\n\nAsistencia **obligatoria**."} />);

    await user.click(screen.getByRole("tab", { name: "Vista previa" }));

    expect(await screen.findByRole("heading", { level: 2, name: "Jornada" })).toBeInTheDocument();
    expect(screen.getByText("obligatoria").tagName).toBe("STRONG");
  });
});
