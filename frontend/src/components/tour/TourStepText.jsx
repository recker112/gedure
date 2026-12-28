import Typography from "@mui/material/Typography";
import { useFocusOnMount } from "../../hooks/utils/useFocusOnMount";

export default function TourStepText({ titleId, bodyId, title, body }) {
  const titleRef = useFocusOnMount();

  return (
    <>
      <Typography ref={titleRef} id={titleId} tabIndex={-1} variant="h6" component="h2" sx={{ outline: "none" }}>
        {title}
      </Typography>
      <Typography id={bodyId} variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        {body}
      </Typography>
    </>
  );
}
