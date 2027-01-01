import { shareImage } from "../lib/share-image";

export { alt, size } from "../lib/page-meta";
export const contentType = "image/png";

export default function Image() {
  return shareImage();
}
