/**
 * React
 */
import { Fragment } from "react";
import { Link as RouterLink } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import MuiLink from "@mui/material/Link";
import Typography from "@mui/material/Typography";

/**
 * Utils
 */
import { isSafeUrl, parseMarkdownBlocks } from "./markdownUtils";

const INLINE_SOURCE = "\\[([^\\]]+)\\]\\(([^)]+)\\)|\\*\\*([^*]+)\\*\\*|`([^`]+)`|\\*([^*]+)\\*";

function renderInline(text, keyPrefix) {
  // Se crea una instancia nueva en cada llamada porque la recursión en
  // negritas reiniciaría `lastIndex` si compartiera un RegExp global.
  const regex = new RegExp(INLINE_SOURCE, "g");
  const nodes = [];
  let lastIndex = 0;
  let match;
  let part = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const key = `${keyPrefix}-${part++}`;
    if (match[1] !== undefined && match[2] !== undefined) {
      const label = match[1];
      const rawUrl = match[2].trim();
      if (isSafeUrl(rawUrl)) {
        if (rawUrl.startsWith("/")) {
          nodes.push(
            <MuiLink key={key} component={RouterLink} to={rawUrl} underline="hover">
              {label}
            </MuiLink>,
          );
        } else {
          nodes.push(
            <MuiLink key={key} href={rawUrl} target="_blank" rel="noopener noreferrer" underline="hover">
              {label}
            </MuiLink>,
          );
        }
      } else {
        nodes.push(<Fragment key={key}>{label}</Fragment>);
      }
    } else if (match[3] !== undefined) {
      nodes.push(<strong key={key}>{renderInline(match[3], `${key}-b`)}</strong>);
    } else if (match[4] !== undefined) {
      nodes.push(
        <Box
          key={key}
          component="code"
          sx={{
            px: 0.6,
            py: 0.15,
            borderRadius: 0.75,
            bgcolor: "action.hover",
            fontFamily: "monospace",
            fontSize: "0.9em",
          }}
        >
          {match[4]}
        </Box>,
      );
    } else if (match[5] !== undefined) {
      nodes.push(<em key={key}>{match[5]}</em>);
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

/**
 * Renderizador declarativo y seguro de Markdown básico (sin `dangerouslySetInnerHTML`).
 * Soporta encabezados (`#`, `##`, `###`), negritas, cursivas, código en línea,
 * listas (`-`/`*` y numeradas), citas (`>`) y enlaces seguros (`http`, `https`, `/`).
 */
export default function MarkdownView({ content, sx }) {
  const blocks = parseMarkdownBlocks(content);

  if (blocks.length === 0) {
    return null;
  }

  return (
    <Box
      sx={[
        {
          minWidth: 0,
          overflowWrap: "anywhere",
          display: "flex",
          flexDirection: "column",
          gap: 2,
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {blocks.map((block, index) => {
        const key = `md-${index}`;

        if (block.type === "heading") {
          const isH3 = block.level >= 3;
          return (
            <Typography
              key={key}
              variant={isH3 ? "h6" : "h5"}
              component={isH3 ? "h3" : "h2"}
              sx={{ mt: index === 0 ? 0 : 1, fontWeight: 600, lineHeight: 1.3 }}
            >
              {renderInline(block.text, key)}
            </Typography>
          );
        }

        if (block.type === "quote") {
          return (
            <Box
              key={key}
              component="blockquote"
              sx={{
                m: 0,
                px: 2,
                py: 1.25,
                borderLeft: 3,
                borderColor: "primary.main",
                bgcolor: "action.hover",
                borderRadius: "0 6px 6px 0",
                color: "text.secondary",
              }}
            >
              {block.lines.map((line, li) => (
                <Fragment key={`${key}-ql-${li}`}>
                  {li > 0 && <br />}
                  {renderInline(line, `${key}-q-${li}`)}
                </Fragment>
              ))}
            </Box>
          );
        }

        if (block.type === "ul" || block.type === "ol") {
          return (
            <Box
              key={key}
              component={block.type}
              sx={{ m: 0, pl: 3, display: "flex", flexDirection: "column", gap: 0.75, lineHeight: 1.7 }}
            >
              {block.items.map((item, ii) => (
                <Box key={`${key}-li-${ii}`} component="li">
                  {renderInline(item, `${key}-i-${ii}`)}
                </Box>
              ))}
            </Box>
          );
        }

        return (
          <Typography key={key} component="p" sx={{ lineHeight: 1.8 }}>
            {block.lines.map((line, li) => (
              <Fragment key={`${key}-pl-${li}`}>
                {li > 0 && <br />}
                {renderInline(line, `${key}-p-${li}`)}
              </Fragment>
            ))}
          </Typography>
        );
      })}
    </Box>
  );
}
