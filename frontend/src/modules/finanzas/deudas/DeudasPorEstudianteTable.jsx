/**
 * React
 */
import { Fragment, useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { formatDate } from "../../../components/utils/dates";

/**
 * Module
 */
import {
  ESTADO_DEUDA_META,
  TIPO_CONCEPTO_LABELS,
  formatMesCorrespondiente,
  formatMonto,
} from "../finanzasLabels";

const TH_SX = {
  fontSize: "11.5px",
  fontWeight: 600,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: "text.secondary",
  borderBottom: 1,
  borderColor: "text.primary",
  px: 1.5,
  py: 1.25,
  whiteSpace: "nowrap",
  textAlign: "left",
};

const TD_SX = {
  px: 1.5,
  py: 1.4,
  borderBottom: 1,
  borderColor: "divider",
  verticalAlign: "middle",
};

const CARD_SX = {
  border: 1,
  borderColor: "divider",
  borderRadius: 1.5,
  bgcolor: "background.surface",
  p: 2,
  minWidth: 0,
};

function chipLabel(d) {
  if (d.mes_correspondiente) return formatMesCorrespondiente(d.mes_correspondiente);
  return TIPO_CONCEPTO_LABELS[d.tipo] ?? d.descripcion;
}

function resumenMeses(deudas) {
  const visibles = deudas.slice(0, 4);
  const ocultos = Math.max(0, deudas.length - visibles.length);
  return { visibles, ocultos };
}

function SublistaDeudas({ deudas, onSelectDeuda }) {
  return (
    <Stack spacing={1} sx={{ py: 1 }}>
      {deudas.map((d) => {
        const meta = ESTADO_DEUDA_META[d.estado] ?? { label: d.estado, color: "default" };
        const esAbierta = d.estado === "pendiente" || d.estado === "parcial";
        return (
          <Stack
            key={d.id}
            direction={{ xs: "column", sm: "row" }}
            spacing={1}
            sx={{
              p: 1.25,
              border: 1,
              borderColor: "divider",
              borderRadius: 1.25,
              bgcolor: "background.surface",
              justifyContent: "space-between",
              alignItems: { sm: "center" },
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                  {d.descripcion}
                </Typography>
                <Chip size="small" label={meta.label} color={meta.color} variant="outlined" />
                {d.vencida && <Chip size="small" label="Vencida" color="error" />}
              </Stack>
              <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                {d.mes_correspondiente ? `${formatMesCorrespondiente(d.mes_correspondiente)} · ` : ""}
                Vence: {formatDate(d.fecha_vencimiento)}
              </Typography>
            </Box>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flexShrink: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                {formatMonto(esAbierta ? d.saldo_pendiente : d.monto, d.moneda)}
              </Typography>
              <Button size="small" onClick={() => onSelectDeuda(d)}>
                Ver detalle
              </Button>
            </Stack>
          </Stack>
        );
      })}
    </Stack>
  );
}

/**
 * Vista agrupada por estudiante/responsable con desglose cronológico expandible.
 */
export default function DeudasPorEstudianteTable({ items, onSelectDeuda, onFiltrarEstudiante }) {
  const [expanded, setExpanded] = useState({});

  const toggle = (clave) => {
    setExpanded((prev) => ({ ...prev, [clave]: !prev[clave] }));
  };

  return (
    <>
      <Box sx={{ display: { xs: "none", md: "block" }, overflowX: "auto" }}>
        <Box component="table" sx={{ width: "100%", borderCollapse: "collapse" }}>
          <Box component="thead">
            <Box component="tr">
              <Box component="th" sx={TH_SX}>Estudiante / Responsable</Box>
              <Box component="th" sx={TH_SX}>Meses / Cargos</Box>
              <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Saldo pendiente</Box>
              <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Acciones</Box>
            </Box>
          </Box>
          <Box component="tbody">
            {items.map((row) => {
              const isOpen = Boolean(expanded[row.clave]);
              const { visibles, ocultos } = resumenMeses(row.deudas ?? []);
              return (
                <Fragment key={row.clave}>
                  <Box component="tr">
                    <Box component="td" sx={TD_SX}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {row.estudiante?.nombre ?? "Cargo a representante"}
                      </Typography>
                      <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                        {row.estudiante?.cedula ? `${row.estudiante.cedula} · ` : ""}
                        {row.representante?.name ?? "—"}
                      </Typography>
                    </Box>
                    <Box component="td" sx={TD_SX}>
                      <Stack direction="row" spacing={0.5} sx={{ flexWrap: "wrap", rowGap: 0.5 }}>
                        {visibles.map((d) => (
                          <Chip
                            key={d.id}
                            size="small"
                            label={chipLabel(d)}
                            color={d.vencida ? "error" : "default"}
                            variant="outlined"
                          />
                        ))}
                        {ocultos > 0 && <Chip size="small" label={`+${ocultos} más`} variant="outlined" />}
                      </Stack>
                      <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.5 }}>
                        {row.abiertas_count} abiertas · {row.vencidas_count} vencidas
                      </Typography>
                    </Box>
                    <Box component="td" sx={{ ...TD_SX, textAlign: "right", whiteSpace: "nowrap" }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                        {formatMonto(row.saldo_pendiente_usd, "USD")}
                      </Typography>
                      {row.saldo_pendiente_ves_centavos > 0 && (
                        <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
                          + {formatMonto(row.saldo_pendiente_ves, "VES")}
                        </Typography>
                      )}
                      {row.equivalente_ves && (
                        <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
                          ≈ {formatMonto(row.equivalente_ves, "VES")}
                        </Typography>
                      )}
                    </Box>
                    <Box component="td" sx={{ ...TD_SX, textAlign: "right", whiteSpace: "nowrap" }}>
                      <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
                        <Button size="small" onClick={() => toggle(row.clave)}>
                          {isOpen ? "Ocultar" : "Ver meses"}
                        </Button>
                        <Button size="small" variant="outlined" onClick={() => onFiltrarEstudiante(row)}>
                          Filtrar lista
                        </Button>
                      </Stack>
                    </Box>
                  </Box>
                  {isOpen && (
                    <Box component="tr">
                      <Box component="td" colSpan={4} sx={{ px: 2, py: 1, borderBottom: 1, borderColor: "divider" }}>
                        <SublistaDeudas deudas={row.deudas ?? []} onSelectDeuda={onSelectDeuda} />
                      </Box>
                    </Box>
                  )}
                </Fragment>
              );
            })}
          </Box>
        </Box>
      </Box>

      <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
        {items.map((row) => {
          const isOpen = Boolean(expanded[row.clave]);
          const { visibles, ocultos } = resumenMeses(row.deudas ?? []);
          return (
            <Box key={row.clave} sx={CARD_SX}>
              <Stack spacing={1} sx={{ minWidth: 0 }}>
                <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                      {row.estudiante?.nombre ?? "Cargo a representante"}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                      {row.representante?.name ?? "—"} · {row.abiertas_count} abiertas · {row.vencidas_count} vencidas
                    </Typography>
                  </Box>
                  <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>
                    {formatMonto(row.saldo_pendiente_usd, "USD")}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={0.5} sx={{ flexWrap: "wrap", rowGap: 0.5 }}>
                  {visibles.map((d) => (
                    <Chip key={d.id} size="small" label={chipLabel(d)} color={d.vencida ? "error" : "default"} variant="outlined" />
                  ))}
                  {ocultos > 0 && <Chip size="small" label={`+${ocultos} más`} variant="outlined" />}
                </Stack>

                <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
                  <Button size="small" onClick={() => toggle(row.clave)}>
                    {isOpen ? "Ocultar" : "Ver meses"}
                  </Button>
                  <Button size="small" variant="outlined" onClick={() => onFiltrarEstudiante(row)}>
                    Filtrar lista
                  </Button>
                </Stack>

                {isOpen && <SublistaDeudas deudas={row.deudas ?? []} onSelectDeuda={onSelectDeuda} />}
              </Stack>
            </Box>
          );
        })}
      </Stack>
    </>
  );
}
