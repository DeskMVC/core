import type { Request, Response } from "@deskmvc/mvc";
import { chartTypes, galleryData } from "../../models/gallery.ts";

export default class IndexController {
  indexAction(request: Request, response: Response) {
    const chart = chartTypes.find(type => type === request.params.chart);
    response.send({ gallery: galleryData(), chart });
  }
}
