import { colors, frames, hangers, selection } from "./posters";
import { galleryViews, sceneFile, shoppingSizes, storefront, variantPath } from "./storefront";
import { SITE_URL } from "./site";

function xml(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

function field(name: string, value: string) {
  return "<g:" + name + ">" + xml(value) + "</g:" + name + ">";
}

function structured(name: "title" | "description", content: string) {
  return "<g:structured_" + name + ">" + field("digital_source_type", "trained_algorithmic_media") +
    field("content", content) + "</g:structured_" + name + ">";
}

export function shoppingFeed(available: boolean) {
  const items = storefront.flatMap(item => {
    const sizes = shoppingSizes(item);
    return sizes.map(size => {
      const v = selection(size)!.product;
      const color = v.color ? colors[v.color] : v.frame ? frames[v.frame] : v.hanger ? hangers[v.hanger] : "";
      const title = "Personligt skolschema – " + v.label;
      return [
        "<item>",
        field("id", size),
        structured("title", title),
        structured("description", item.intro + " " + item.detail),
        field("link", SITE_URL + variantPath(item, size)),
        field("image_link", SITE_URL + item.image),
        ...galleryViews[item.id].map(view => field("additional_image_link", SITE_URL + "/miljo/" + sceneFile(item.id, view))),
        field("product_type", "Personliga skolscheman > " + item.name),
        field("price", (v.price / 100).toFixed(2) + " SEK"),
        field("availability", available ? "in_stock" : "out_of_stock"),
        field("condition", "new"),
        field("brand", "Fixa schemat"),
        // The finished personalised print has no assigned GTIN or manufacturer part number.
        field("identifier_exists", "no"),
        sizes.length > 1 && field("item_group_id", "schema-" + item.id),
        color && field("color", color),
        v.kind !== "bag" && field("size", v.name),
        v.cut && field("age_group", v.cut === "kids" ? "kids" : "adult"),
        v.cut && field("gender", "unisex"),
        "<g:shipping><g:country>SE</g:country><g:price>0.00 SEK</g:price></g:shipping>",
        "</item>",
      ].filter(Boolean).join("\n");
    });
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>\n' +
    "<title>Fixa schemat</title><link>" + SITE_URL + "/produkter</link>" +
    "<description>Produkter med eget skolschema</description>\n" +
    items.join("\n") + "\n</channel></rss>";
}
