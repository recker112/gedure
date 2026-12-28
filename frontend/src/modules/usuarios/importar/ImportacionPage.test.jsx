import { afterEach, describe, expect, test, vi } from "vitest";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveUsuarios } from "../test/usuariosBackend";

const TIMEOUT = { timeout: 8000 };
const FULL_OWNER_ACCESS = { permissions: {}, roles: ["owner"], is_owner: true };

function stubDownloadApis() {
  const createObjectURL = vi.fn(() => "blob:mock-download");
  const revokeObjectURL = vi.fn();
  const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

  const prevCreate = URL.createObjectURL;
  const prevRevoke = URL.revokeObjectURL;
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = revokeObjectURL;

  return {
    createObjectURL,
    revokeObjectURL,
    clickSpy,
    restore() {
      URL.createObjectURL = prevCreate;
      URL.revokeObjectURL = prevRevoke;
      clickSpy.mockRestore();
    },
  };
}

describe("Asistente de importación (/gedure/usuarios/importar)", () => {
  afterEach(() => {
    vi.useRealTimers();
    resetAuth();
  });

  test("sin usuarios.usuario.importar redirige a /gedure/no-perm", async () => {
    serveUsuarios();
    signIn({ permissions: { "usuarios.usuario.show": true }, roles: ["admin"] });
    const { router } = renderRoute("/gedure/usuarios/importar");

    await screen.findByText(/No tienes permiso/i, {}, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("descarga las plantillas Excel y CSV según el tipo seleccionado", async () => {
    const downloads = stubDownloadApis();
    try {
      const { calls } = serveUsuarios();
      signIn(FULL_OWNER_ACCESS);
      const user = userEvent.setup();
      renderRoute("/gedure/usuarios/importar");

      await screen.findByText("Importación masiva", {}, TIMEOUT);

      await user.click(screen.getByRole("button", { name: /Plantilla Excel/i }));
      await waitFor(() => {
        const req = calls.find(
          (c) => c.method === "GET" && c.path === "/importaciones/plantilla",
        );
        expect(req).toBeDefined();
        expect(req.search.get("tipo")).toBe("representantes_estudiantes");
        expect(req.search.get("formato")).toBe("xlsx");
      });
      expect(downloads.createObjectURL).toHaveBeenCalledTimes(1);

      await user.click(screen.getByRole("radio", { name: "Personal" }));
      expect(screen.getByText("Plantilla de personal")).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: /Plantilla CSV/i }));
      await waitFor(() => {
        const csvReq = calls.find(
          (c) =>
            c.method === "GET" &&
            c.path === "/importaciones/plantilla" &&
            c.search.get("formato") === "csv",
        );
        expect(csvReq).toBeDefined();
        expect(csvReq.search.get("tipo")).toBe("personal");
      });
      expect(downloads.createObjectURL).toHaveBeenCalledTimes(2);
    } finally {
      downloads.restore();
    }
  });

  test("sube un archivo desde ImportarPage y navega a /gedure/usuarios/importar/:id", async () => {
    const { calls } = serveUsuarios();
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();
    const { router } = renderRoute("/gedure/usuarios/importar");

    // Historial cargado
    expect(await screen.findByText("matricula_inicial.xlsx", {}, TIMEOUT)).toBeInTheDocument();

    const file = new File(["cedula;nombre;correo;rol\n"], "nuevos_representantes.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const fileInput = screen.getByLabelText("Seleccionar archivo");
    await user.upload(fileInput, file);

    expect(screen.getByText("nuevos_representantes.xlsx")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Subir y validar/i }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/gedure/usuarios/importar/50");
    }, TIMEOUT);

    const postCall = calls.find((c) => c.method === "POST" && c.path === "/importaciones");
    expect(postCall).toBeDefined();
    expect(postCall.body).toBeInstanceOf(FormData);
    expect(postCall.body.get("tipo")).toBe("representantes_estudiantes");
    expect(postCall.body.get("archivo").name).toBe("nuevos_representantes.xlsx");

    expect(await screen.findByText("Validando el archivo...", {}, TIMEOUT)).toBeInTheDocument();
  });

  test("sondea validando -> validada, previsualiza errores, descarga CSV, confirma y sondea aplicando -> completada", async () => {
    const downloads = stubDownloadApis();
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      let fase = "validando";
      let getCount = 0;

      const baseImp = {
        id: 77,
        tipo: "representantes_estudiantes",
        nombre_original: "lote_estudiantes.xlsx",
        user: { id: 1, name: "Owner Principal" },
        opciones: null,
        error: null,
        validada_at: null,
        aplicada_at: null,
        created_at: "2026-12-17T12:00:00.000Z",
        updated_at: "2026-12-17T12:00:00.000Z",
      };

      const resumenValidada = {
        filas: 3,
        validas: 2,
        con_error: 1,
        usuarios_nuevos: 2,
        usuarios_existentes: 0,
        estudiantes_nuevos: 2,
        estudiantes_existentes: 0,
        vinculos_nuevos: 2,
        avisos: ["columna_extra"],
      };

      const resumenCompletada = {
        ...resumenValidada,
        aplicadas: 2,
        fallidas: 0,
        usuarios_creados: 2,
        usuarios_actualizados: 0,
        estudiantes_creados: 2,
        estudiantes_actualizados: 0,
        vinculos_creados: 2,
      };

      const filasPorEstado = {
        validada: [
          {
            id: 201,
            numero: 2,
            datos: {
              estudiante_cedula: "33111222",
              estudiante_nombres: "Ana",
              estudiante_apellidos: "Silva",
              representante_cedula: "14555666",
              representante_nombre: "Luis Silva",
              representante_correo: "luis@example.com",
            },
            estado: "valida",
            errores: null,
            resultado: null,
          },
          {
            id: 202,
            numero: 3,
            datos: {
              estudiante_cedula: "33999000",
              estudiante_nombres: "Pedro",
              estudiante_apellidos: "Díaz",
              representante_cedula: "15222333",
              representante_nombre: "Rosa Díaz",
              representante_correo: "",
            },
            estado: "error",
            errores: { representante_correo: ["El correo es obligatorio"] },
            resultado: null,
          },
        ],
        completada: [
          {
            id: 201,
            numero: 2,
            datos: {
              estudiante_cedula: "33111222",
              estudiante_nombres: "Ana",
              estudiante_apellidos: "Silva",
              representante_cedula: "14555666",
              representante_nombre: "Luis Silva",
              representante_correo: "luis@example.com",
            },
            estado: "aplicada",
            errores: null,
            resultado: { usuario: "creado", estudiante: "creado", vinculo: "creado" },
          },
          {
            id: 202,
            numero: 3,
            datos: {
              estudiante_cedula: "33999000",
              estudiante_nombres: "Pedro",
              estudiante_apellidos: "Díaz",
              representante_cedula: "15222333",
              representante_nombre: "Rosa Díaz",
              representante_correo: "",
            },
            estado: "error",
            errores: { representante_correo: ["El correo es obligatorio"] },
            resultado: null,
          },
        ],
      };

      const { calls } = serveUsuarios({
        "GET /importaciones/{id}": () => {
          getCount += 1;
          if (fase === "validando" && getCount >= 2) {
            fase = "validada";
          } else if (fase === "aplicando") {
            fase = "completada";
          }

          if (fase === "validando") {
            return { body: { status: 200, data: { ...baseImp, estado: "validando", resumen: null } } };
          }
          if (fase === "validada") {
            return {
              body: {
                status: 200,
                data: {
                  ...baseImp,
                  estado: "validada",
                  resumen: resumenValidada,
                  validada_at: "2026-12-17T12:01:00.000Z",
                },
              },
            };
          }
          if (fase === "aplicando") {
            return {
              body: {
                status: 200,
                data: { ...baseImp, estado: "aplicando", resumen: resumenValidada },
              },
            };
          }
          return {
            body: {
              status: 200,
              data: {
                ...baseImp,
                estado: "completada",
                resumen: resumenCompletada,
                aplicada_at: "2026-12-17T12:02:00.000Z",
              },
            },
          };
        },
        "GET /importaciones/{id}/filas": ({ search }) => {
          const estado = search.get("estado") ?? "";
          const source = fase === "completada" ? filasPorEstado.completada : filasPorEstado.validada;
          const filtered = estado ? source.filter((r) => r.estado === estado) : source;
          return {
            body: {
              status: 200,
              data: filtered,
              meta: {
                current_page: 1,
                last_page: 1,
                per_page: 25,
                total: filtered.length,
                from: filtered.length ? 1 : null,
                to: filtered.length ? filtered.length : null,
              },
            },
          };
        },
        "POST /importaciones/{id}/confirmar": ({ body }) => {
          fase = "aplicando";
          return {
            status: 202,
            body: {
              status: 202,
              msg: "Importación confirmada. Aplicando los cambios",
              data: {
                ...baseImp,
                estado: "aplicando",
                opciones: body,
                resumen: resumenValidada,
              },
            },
          };
        },
        "GET /importaciones/{id}/errores": () => ({
          status: 200,
          body: "fila;errores\n3;El correo es obligatorio\n",
        }),
      });

      signIn(FULL_OWNER_ACCESS);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      renderRoute("/gedure/usuarios/importar/77");

      // 1. Estado inicial: validando
      expect(await screen.findByText("Validando el archivo...", {}, TIMEOUT)).toBeInTheDocument();

      // 2. Avanza el sondeo de respaldo (4000ms) -> pasa a validada
      await act(async () => {
        await vi.advanceTimersByTimeAsync(4100);
      });

      expect(await screen.findByText("Opciones antes de confirmar", {}, TIMEOUT)).toBeInTheDocument();
      expect(screen.getByText(/columna_extra/)).toBeInTheDocument();
      expect(await screen.findByText(/El correo es obligatorio/, {}, TIMEOUT)).toBeInTheDocument();

      // Descargar CSV de errores
      await user.click(screen.getByRole("button", { name: /Descargar errores/i }));
      await waitFor(() => {
        expect(calls.some((c) => c.method === "GET" && c.path === "/importaciones/77/errores")).toBe(true);
      });
      expect(downloads.createObjectURL).toHaveBeenCalledTimes(1);

      // Marcar opciones y confirmar
      await user.click(screen.getByRole("checkbox", { name: /Actualizar registros existentes/i }));
      await user.click(
        screen.getByRole("checkbox", { name: /Enviar enlace de activación a las cuentas nuevas/i }),
      );
      await user.click(screen.getByRole("button", { name: /Confirmar importación \(2 filas\)/i }));

      await waitFor(() => {
        const confirmCall = calls.find(
          (c) => c.method === "POST" && c.path === "/importaciones/77/confirmar",
        );
        expect(confirmCall).toBeDefined();
        expect(confirmCall.body).toEqual({
          actualizar_existentes: true,
          enviar_activacion: true,
        });
      });

      // Avanza el sondeo de respaldo (4000ms) -> pasa a completada
      await act(async () => {
        await vi.advanceTimersByTimeAsync(4100);
      });

      expect(
        await screen.findByText("Importación completada correctamente.", {}, TIMEOUT),
      ).toBeInTheDocument();
      expect(screen.getByText("Filas aplicadas")).toBeInTheDocument();
      expect(screen.getByText("Cuentas creadas")).toBeInTheDocument();
    } finally {
      downloads.restore();
    }
  });

  test("permite descartar una importación validada con ConfirmDialog y vuelve al listado", async () => {
    const { calls } = serveUsuarios({
      "GET /importaciones/{id}": () => ({
        body: {
          status: 200,
          data: {
            id: 88,
            tipo: "personal",
            estado: "validada",
            nombre_original: "profesores.csv",
            user: { id: 1, name: "Owner Principal" },
            opciones: null,
            resumen: {
              filas: 1,
              validas: 1,
              con_error: 0,
              usuarios_nuevos: 1,
              usuarios_existentes: 0,
              estudiantes_nuevos: 0,
              estudiantes_existentes: 0,
              vinculos_nuevos: 0,
              avisos: [],
            },
            error: null,
            validada_at: "2026-12-17T12:01:00.000Z",
            aplicada_at: null,
            created_at: "2026-12-17T12:00:00.000Z",
            updated_at: "2026-12-17T12:01:00.000Z",
          },
        },
      }),
      "GET /importaciones/{id}/filas": () => ({
        body: {
          status: 200,
          data: [],
          meta: { current_page: 1, last_page: 1, per_page: 25, total: 0, from: null, to: null },
        },
      }),
      "DELETE /importaciones/{id}": () => ({
        body: {
          status: 200,
          msg: "Importación descartada",
          data: { id: 88, estado: "descartada" },
        },
      }),
    });

    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();
    const { router } = renderRoute("/gedure/usuarios/importar/88");

    expect(await screen.findByText("profesores.csv", {}, TIMEOUT)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Descartar$/i }));

    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /^Descartar$/i }));

    await waitFor(() => {
      expect(calls.some((c) => c.method === "DELETE" && c.path === "/importaciones/88")).toBe(true);
      expect(router.state.location.pathname).toBe("/gedure/usuarios/importar");
    }, TIMEOUT);
  });
});
