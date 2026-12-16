// Written by workers/spw-quest/carry-arcs.mjs from the site's history; do not edit by hand.
// Refresh it by running the carry; the page in assets/arcs/ is rendered from it (src/arcs.js).
export const ARCS = Object.freeze({
  "asOf": "2026-12-11",
  "windows": [
    7,
    30,
    90
  ],
  "total": [
    4,
    125,
    528
  ],
  "lenses": [
    {
      "key": "cook",
      "counts": [
        0,
        4,
        4
      ],
      "example": "ferment[cook]{salinity.succession}<jar>",
      "route": "/_partials/cms/recipes-ledger.html",
      "rising": false
    },
    {
      "key": "syntax",
      "counts": [
        0,
        4,
        4
      ],
      "example": "shot[syntax]{camera.light.lens}<attention>",
      "route": "/_partials/cms/spw-experiments.html",
      "rising": false
    },
    {
      "key": "reading",
      "counts": [
        0,
        3,
        8
      ],
      "example": "kitchen[reading]{reduction.ratio}<recipes>",
      "route": "/_partials/cms/home-issue.html",
      "rising": false
    },
    {
      "key": "direction",
      "counts": [
        0,
        2,
        3
      ],
      "example": "workbench[direction]{kernel.policy.slots}<align>",
      "route": "/projects/spw-workbench/",
      "rising": false
    },
    {
      "key": "record",
      "counts": [
        0,
        2,
        3
      ],
      "example": "screenshot[record]{ask.offer.agreement.reference}",
      "route": "/",
      "rising": false
    },
    {
      "key": "entry",
      "counts": [
        1,
        2,
        2
      ],
      "example": "studio[entry]{visual, story, web, language, practice}<explore>",
      "route": "/",
      "rising": false
    },
    {
      "key": "instrument",
      "counts": [
        0,
        2,
        2
      ],
      "example": "room[instrument]{question;answer;screenshot}",
      "route": "/design/experiments/",
      "rising": false
    },
    {
      "key": "material",
      "counts": [
        0,
        2,
        2
      ],
      "example": "studio[material]{texture, light}<explore>",
      "route": "/now/",
      "rising": false
    },
    {
      "key": "pfp",
      "counts": [
        0,
        2,
        2
      ],
      "example": "creator[pfp]{drop.kit.palette}<edition>",
      "route": "/services/creator/",
      "rising": false
    },
    {
      "key": "playable",
      "counts": [
        0,
        2,
        2
      ],
      "example": "library[playable]{role.artifact.evidence}",
      "route": "/",
      "rising": false
    }
  ],
  "projections": [
    {
      "key": "explore",
      "counts": [
        1,
        6,
        6
      ],
      "example": "studio[entry]{visual, story, web, language, practice}<explore>",
      "route": "/",
      "rising": false
    },
    {
      "key": "now",
      "counts": [
        1,
        5,
        10
      ],
      "example": "!dispatch(dec_05){ canvas; memory; settings; selectors }<now>",
      "route": "/now/",
      "rising": false
    },
    {
      "key": "live",
      "counts": [
        1,
        4,
        6
      ],
      "example": "^receipt(dec_05){ canvas; memory }<live>",
      "route": "/now/",
      "rising": false
    },
    {
      "key": "tradition",
      "counts": [
        0,
        3,
        4
      ],
      "example": "(production)season{ oct; nov; dec_13 }<tradition>",
      "route": "/now/",
      "rising": false
    },
    {
      "key": "workbench",
      "counts": [
        0,
        3,
        4
      ],
      "example": "~prompt{ inspect; prime; rehearse }<workbench>",
      "route": "/",
      "rising": false
    },
    {
      "key": "align",
      "counts": [
        0,
        3,
        3
      ],
      "example": "kernel[separation]{seed.policy.tokens}<align>",
      "route": "/projects/spw-workbench/",
      "rising": false
    },
    {
      "key": "atlas",
      "counts": [
        0,
        3,
        3
      ],
      "example": "spw[syntax]{curiosity.cms.theater}<atlas>",
      "route": "/_partials/cms/spw-experiments.html",
      "rising": false
    },
    {
      "key": "attention",
      "counts": [
        0,
        2,
        4
      ],
      "example": "shot[syntax]{camera.light.lens}<attention>",
      "route": "/_partials/cms/spw-experiments.html",
      "rising": false
    },
    {
      "key": "handoff",
      "counts": [
        0,
        2,
        3
      ],
      "example": "workbench[backlog]{seed.cli.lsp.contracts}<handoff>",
      "route": "/projects/spw-workbench/",
      "rising": false
    },
    {
      "key": "season",
      "counts": [
        0,
        2,
        3
      ],
      "example": "ecosystem[theme]{backdrop,card,seed}(event)<season>",
      "route": "/services/ecosystem/",
      "rising": false
    }
  ],
  "marks": [
    {
      "key": "^",
      "counts": [
        1,
        10,
        10
      ],
      "example": "^receipt(dec_05){ canvas; memory }<live>",
      "route": "/now/",
      "rising": false
    },
    {
      "key": "~",
      "counts": [
        0,
        7,
        8
      ],
      "example": "~play(wednesday){ table; canon }<stage>",
      "route": "/play/",
      "rising": false
    },
    {
      "key": "!",
      "counts": [
        1,
        5,
        5
      ],
      "example": "!dispatch(dec_05){ canvas; memory; settings; selectors }<now>",
      "route": "/now/",
      "rising": false
    },
    {
      "key": "@",
      "counts": [
        0,
        5,
        5
      ],
      "example": "@services{ scope, creator, systems, ecosystem }<lane>",
      "route": "/services/",
      "rising": false
    },
    {
      "key": "?",
      "counts": [
        0,
        2,
        3
      ],
      "example": "?topics{ film, software, craft, math }<atlas>",
      "route": "/topics/",
      "rising": false
    },
    {
      "key": "*",
      "counts": [
        0,
        2,
        2
      ],
      "example": "*memory(campaign){ logs; pressure; canon }<recap>",
      "route": "/play/",
      "rising": false
    },
    {
      "key": "#>",
      "counts": [
        0,
        2,
        2
      ],
      "example": "#>home_frame{ software, art, spw }<atlas>",
      "route": "/",
      "rising": false
    }
  ],
  "subjects": [
    {
      "key": "workbench",
      "counts": [
        0,
        10,
        20
      ],
      "example": "workbench[backlog]{seed.cli.lsp.contracts}<handoff>",
      "route": "/projects/spw-workbench/",
      "rising": false
    },
    {
      "key": "studio",
      "counts": [
        1,
        9,
        9
      ],
      "example": "studio[entry]{visual, story, web, language, practice}<explore>",
      "route": "/",
      "rising": false
    },
    {
      "key": "season",
      "counts": [
        0,
        4,
        7
      ],
      "example": "(production)season{ oct; nov; dec_13 }<tradition>",
      "route": "/now/",
      "rising": false
    },
    {
      "key": "dispatch",
      "counts": [
        1,
        4,
        4
      ],
      "example": "!dispatch(dec_05){ canvas; memory; settings; selectors }<now>",
      "route": "/now/",
      "rising": false
    },
    {
      "key": "receipt",
      "counts": [
        1,
        4,
        4
      ],
      "example": "^receipt(dec_05){ canvas; memory }<live>",
      "route": "/now/",
      "rising": false
    },
    {
      "key": "tiktok",
      "counts": [
        0,
        4,
        4
      ],
      "example": "tiktok[subscriber]{recurring.back}(studio)<cycle>",
      "route": "/tiktok/",
      "rising": false
    },
    {
      "key": "card",
      "counts": [
        0,
        3,
        4
      ],
      "example": "card{ claim; state; evidence } ~> <next>",
      "route": "/cards/",
      "rising": false
    },
    {
      "key": "practice",
      "counts": [
        0,
        2,
        7
      ],
      "example": "practice{ math, art, language } ~> <trace>",
      "route": "/now/",
      "rising": false
    },
    {
      "key": "play",
      "counts": [
        0,
        2,
        6
      ],
      "example": "~play(wednesday){ table; canon }<stage>",
      "route": "/play/",
      "rising": false
    },
    {
      "key": "cauldron",
      "counts": [
        0,
        2,
        3
      ],
      "example": "cauldron[lens]{terms}<projection>",
      "route": "/topics/software/spw/",
      "rising": false
    }
  ],
  "shapes": [
    {
      "key": "word[lens]{body}<point>",
      "counts": [
        1,
        37,
        223
      ],
      "example": "studio[entry]{visual, story, web, language, practice}<explore>",
      "route": "/",
      "rising": false
    },
    {
      "key": "word[lens]{body}",
      "counts": [
        0,
        21,
        147
      ],
      "example": "spw[reading]{open.sit}",
      "route": "/topics/software/spw/",
      "rising": false
    },
    {
      "key": "word[lens]{body}<point>(scene)",
      "counts": [
        0,
        8,
        84
      ],
      "example": "ecosystem[theme]{backdrop,card,seed}(event)<season>",
      "route": "/services/ecosystem/",
      "rising": false
    },
    {
      "key": "word{body}<point>",
      "counts": [
        0,
        8,
        8
      ],
      "example": "reader@topics{ question ~> neighbor }<shelf>",
      "route": "/topics/",
      "rising": false
    },
    {
      "key": "word{body}<point>(scene)",
      "counts": [
        1,
        8,
        8
      ],
      "example": "(studio)now{ canvas, folios, story }<practice>",
      "route": "/",
      "rising": false
    },
    {
      "key": "^word{body}<point>(scene)",
      "counts": [
        1,
        7,
        7
      ],
      "example": "^receipt(dec_05){ canvas; memory }<live>",
      "route": "/now/",
      "rising": false
    },
    {
      "key": "word{body}",
      "counts": [
        0,
        6,
        6
      ],
      "example": "bundle{ art, web, software } ~> <deliverable>",
      "route": "/services/",
      "rising": false
    },
    {
      "key": "!word{body}<point>(scene)",
      "counts": [
        1,
        3,
        3
      ],
      "example": "!dispatch(dec_05){ canvas; memory; settings; selectors }<now>",
      "route": "/now/",
      "rising": false
    },
    {
      "key": "~word{body}<point>",
      "counts": [
        0,
        3,
        3
      ],
      "example": "~prompt{ inspect; prime; rehearse }<workbench>",
      "route": "/",
      "rising": false
    },
    {
      "key": "?word{body}<point>",
      "counts": [
        0,
        2,
        2
      ],
      "example": "?topics{ film, software, craft, math }<atlas>",
      "route": "/topics/",
      "rising": false
    }
  ]
});
