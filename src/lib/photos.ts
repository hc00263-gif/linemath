/** Archival and documentary photographs used on the site, with their credits (shown in the footer). */
export interface Photo {
  src: string;
  width: number;
  height: number;
  alt: string;
  title: string;
  creator: string;
  licence: string;
  licenceUrl: string;
  sourceUrl: string;
  via: string;
}

export const PHOTOS = {
  wynn: {
    src: "/photos/wynn-sportsbook-2010.jpg",
    width: 1800,
    height: 1048,
    alt: "The sportsbook at Wynn Las Vegas in 2010: rows of seats facing walls of odds boards and game screens",
    title: "Sportsbook at Wynn Las Vegas (2010)",
    creator: "xiquinhosilva",
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/w/index.php?curid=125212231",
    via: "Wikimedia Commons",
  },
  mgm: {
    src: "/photos/mgm-grand-sportsbook.jpg",
    width: 1600,
    height: 1066,
    alt: "Bettors in the MGM Grand sportsbook watching a curved wall of screens and odds boards",
    title: "Sports betting at MGM Grand Las Vegas",
    creator: "Chad Davis",
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/w/index.php?curid=194780732",
    via: "Wikimedia Commons",
  },
  georgetown: {
    src: "/photos/georgetown-washington-and-lee-1920.jpg",
    width: 1024,
    height: 829,
    alt: "Georgetown and Washington and Lee players pile up on the line in front of a packed grandstand, 1920",
    title: "Georgetown, Wash. & Lee game, 1920",
    creator: "Library of Congress",
    licence: "CC0",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    sourceUrl: "https://www.rawpixel.com/image/6871716/georgetown-wash-and-lee-game-1920",
    via: "rawpixel",
  },
  coleman: {
    src: "/photos/colemans-scoreboard-1924.jpg",
    width: 1024,
    height: 739,
    alt: "Coleman's electric baseball scoreboard on a theatre stage in 1924, showing the diamond between Nationals and Detroit",
    title: "Coleman's scoreboard invention, 1924",
    creator: "Library of Congress",
    licence: "CC0",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    sourceUrl: "https://www.rawpixel.com/image/6976143/colemans-scoreboard-invention-8224",
    via: "rawpixel",
  },
  peckinpaugh: {
    src: "/photos/peckinpaugh-out-at-home-1924.jpg",
    width: 1024,
    height: 826,
    alt: "Roger Peckinpaugh slides into home plate and is tagged out by the catcher, around 1924",
    title: "Peckinpaugh out at home, 1924 or 1925",
    creator: "Library of Congress",
    licence: "Public domain",
    licenceUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    sourceUrl: "https://www.flickr.com/photos/39735679@N00/416096774",
    via: "Flickr",
  },
} satisfies Record<string, Photo>;

export const PHOTO_LIST: Photo[] = Object.values(PHOTOS);
