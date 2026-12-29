import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import ResponsivePanel from "../../components/ui/ResponsivePanel";
import SectionLabel from "../../components/ui/SectionLabel";
import useTitleHook from "../../hooks/utils/useTitleHook";
import CarteleraComunicadosTab from "./CarteleraComunicadosTab";
import {
  COM_TITLE_ID,
  ComunicadoDetalle,
  NOT_TITLE_ID,
  NoticiaDetalle,
} from "./CarteleraDetailPanels";
import CarteleraNoticiasTab from "./CarteleraNoticiasTab";

export default function CarteleraPage() {
  useTitleHook("Cartelera");
  const [searchParams, setSearchParams] = useSearchParams();
  const comunicadoQueryId = Number(searchParams.get("comunicado") ?? 0);
  const noticiaQuerySlug = searchParams.get("noticia") ?? "";
  const initialTab = searchParams.get("tab") === "noticias" || noticiaQuerySlug ? "noticias" : "comunicados";

  const [tab, setTab] = useState(initialTab);
  const [selectedComId, setSelectedComId] = useState(null);
  const [selectedNotSlug, setSelectedNotSlug] = useState(null);

  const activeComId = selectedComId ?? (comunicadoQueryId > 0 ? comunicadoQueryId : null);
  const activeNotSlug = selectedNotSlug ?? (noticiaQuerySlug || null);

  const closeCom = () => {
    setSelectedComId(null);
    if (searchParams.has("comunicado")) {
      const next = new URLSearchParams(searchParams);
      next.delete("comunicado");
      setSearchParams(next, { replace: true });
    }
  };

  const closeNot = () => {
    setSelectedNotSlug(null);
    if (searchParams.has("noticia")) {
      const next = new URLSearchParams(searchParams);
      next.delete("noticia");
      setSearchParams(next, { replace: true });
    }
  };

  const handleTab = (_e, nextTab) => {
    setTab(nextTab);
    const next = new URLSearchParams(searchParams);
    next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, minWidth: 0 }}>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Comunidad · Cartelera</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Cartelera
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Comunicados oficiales dirigidos a tu cuenta y noticias de la comunidad escolar.
        </Typography>
      </Box>

      <Divider sx={{ my: 0.5, borderColor: "text.primary" }} />

      <Tabs value={tab} onChange={handleTab} sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Tab value="comunicados" label="Comunicados" />
        <Tab value="noticias" label="Noticias" />
      </Tabs>

      {tab === "comunicados" ? (
        <CarteleraComunicadosTab onSelect={setSelectedComId} />
      ) : (
        <CarteleraNoticiasTab onSelect={setSelectedNotSlug} />
      )}

      <ResponsivePanel open={Boolean(activeComId)} onClose={closeCom} labelledBy={COM_TITLE_ID} width={600}>
        {activeComId ? <ComunicadoDetalle key={activeComId} id={activeComId} onClose={closeCom} /> : null}
      </ResponsivePanel>

      <ResponsivePanel open={Boolean(activeNotSlug)} onClose={closeNot} labelledBy={NOT_TITLE_ID} width={680}>
        {activeNotSlug ? <NoticiaDetalle key={activeNotSlug} slug={activeNotSlug} onClose={closeNot} /> : null}
      </ResponsivePanel>
    </Box>
  );
}
