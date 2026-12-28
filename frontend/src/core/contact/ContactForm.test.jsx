import { afterEach, describe, expect, test } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AppProviders } from "../../App";
import { resetAuth } from "../../test/authBackend";
import { mockRoutes } from "../../test/mockFetch";
import ContactForm, { MAX_MESSAGE } from "./ContactForm";

const renderForm = () =>
  render(
    <AppProviders>
      <ContactForm />
    </AppProviders>,
  );

describe("ContactForm", () => {
  afterEach(resetAuth);

  test("cuenta los caracteres del mensaje e incluye el campo honeypot oculto", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByRole("textbox", { name: /Mensaje/ }), "Hola mundo");
    expect(screen.getByText(`10/${MAX_MESSAGE} caracteres`)).toBeInTheDocument();

    const honeypot = document.querySelector('input[name="website"]');
    expect(honeypot).toBeInTheDocument();
    expect(honeypot).toHaveAttribute("tabindex", "-1");
    expect(honeypot.parentElement).toHaveAttribute("aria-hidden", "true");
  });

  test("envía a POST /publico/contacto, muestra el código SOP y limpia el formulario", async () => {
    const backend = mockRoutes({
      "POST /publico/contacto": {
        status: 201,
        body: {
          status: 201,
          msg: "Hemos recibido tu mensaje. Te responderemos a la brevedad.",
          data: { codigo: "SOP-2026-0001" },
        },
      },
    });

    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByRole("textbox", { name: /Nombre y apellido/ }), "Ana Pérez");
    await user.type(screen.getByRole("textbox", { name: /Correo electrónico/ }), "ana@example.com");
    await user.type(screen.getByRole("textbox", { name: /Asunto/ }), "Inscripciones");
    await user.type(screen.getByRole("textbox", { name: /Mensaje/ }), "Quisiera información sobre cupos.");
    await user.click(screen.getByRole("button", { name: "Enviar mensaje" }));

    expect(await screen.findByRole("status")).toHaveTextContent("SOP-2026-0001");
    expect(backend.calls).toHaveLength(1);
    expect(backend.calls[0].body).toMatchObject({
      nombre_contacto: "Ana Pérez",
      email_contacto: "ana@example.com",
      asunto: "Inscripciones",
      mensaje: "Quisiera información sobre cupos.",
      website: "",
    });
    await waitFor(() => {
      expect(screen.getByRole("textbox", { name: /Nombre y apellido/ })).toHaveValue("");
    });
  });

  test("muestra errores 422 por campo y alerta clara ante 429", async () => {
    mockRoutes({
      "POST /publico/contacto": {
        status: 422,
        body: {
          status: 422,
          msg: "Revisa los campos.",
          errors: { email_contacto: ["Correo inválido."] },
        },
      },
    });

    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByRole("textbox", { name: /Nombre y apellido/ }), "Ana Pérez");
    await user.type(screen.getByRole("textbox", { name: /Correo electrónico/ }), "ana@example.com");
    await user.type(screen.getByRole("textbox", { name: /Asunto/ }), "Inscripciones");
    await user.type(screen.getByRole("textbox", { name: /Mensaje/ }), "Quisiera información sobre cupos.");
    await user.click(screen.getByRole("button", { name: "Enviar mensaje" }));

    expect(await screen.findByText("Correo inválido.")).toBeInTheDocument();

    mockRoutes({
      "POST /publico/contacto": {
        status: 429,
        body: {
          status: 429,
          msg: "Demasiados intentos. Espera un momento e inténtalo de nuevo",
        },
      },
    });

    const form = screen.getByRole("form", { name: "Formulario de contacto" });
    await user.click(screen.getByRole("button", { name: "Enviar mensaje" }));
    expect(await within(form).findByRole("alert")).toHaveTextContent(/Demasiados intentos/);
  });
});
