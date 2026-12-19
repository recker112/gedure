import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { FormProvider, useForm } from "react-hook-form";

import { DateHook } from "./DateHook";

function Form({ defaultValue = "", onSubmit, ...props }) {
  const methods = useForm({ defaultValues: { fecha: defaultValue } });
  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onSubmit)} noValidate>
        <DateHook name="fecha" label="Fecha de prueba" {...props} />
        <button type="submit">Enviar</button>
      </form>
    </FormProvider>
  );
}

function setup(props = {}) {
  const onSubmit = vi.fn();
  render(
    <ThemeProvider theme={createTheme()}>
      <Form onSubmit={onSubmit} {...props} />
    </ThemeProvider>,
  );
  return onSubmit;
}

const dateGroup = () => screen.getByRole("group", { name: /^Fecha de prueba/ });
const typeDate = (value) => fireEvent.change(dateGroup().parentElement.querySelector("input"), { target: { value } });
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Enviar" }));

describe("DateHook (MUI X DatePicker)", () => {
  test("muestra el valor en formato DD/MM/YYYY y devuelve YYYY-MM-DD", async () => {
    const onSubmit = setup({ defaultValue: "2026-09-15" });
    expect(dateGroup()).toHaveTextContent("15/09/2026");

    typeDate("20/10/2026");
    submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toEqual({ fecha: "2026-10-20" });
  });

  test("marca required automáticamente cuando rules.required está presente", async () => {
    const onSubmit = setup({ rules: { required: "Indica la fecha" } });
    expect(dateGroup().parentElement.querySelector("input")).toBeRequired();

    submit();
    expect(await screen.findByText("Indica la fecha")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("rechaza fechas incompletas y fechas futuras con birthdate", async () => {
    const onSubmit = setup({ birthdate: true });
    typeDate("01/01/2999");
    submit();
    expect(await screen.findByText("La fecha no puede ser futura")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("una fecha a medias da 'Fecha no válida' al perder el foco", async () => {
    const onSubmit = setup({ defaultValue: "2026-09-15" });
    const [day] = screen.getAllByRole("spinbutton");
    fireEvent.focus(day);
    fireEvent.keyDown(day, { key: "Delete" });
    expect(dateGroup()).toHaveTextContent("DD/09/2026");
    fireEvent.blur(day);
    submit();
    expect(await screen.findByText("Fecha no válida")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("en modo month muestra MM/YYYY y devuelve YYYY-MM", async () => {
    const onSubmit = setup({ defaultValue: "2026-10", month: true });
    expect(dateGroup()).toHaveTextContent("10/2026");

    typeDate("11/2026");
    submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toEqual({ fecha: "2026-11" });
  });
});
