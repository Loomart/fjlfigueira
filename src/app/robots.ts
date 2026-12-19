import type { MetadataRoute } from "next";
import { modoDemo } from "@/lib/demo";

export default function robots(): MetadataRoute.Robots {
  if (modoDemo()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/encomenda", "/carrinho", "/checkout", "/pagamentos"] },
  };
}
