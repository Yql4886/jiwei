/**
 * 由 scripts/prepare-ielts-papers.py 生成，**不要手改**。
 *
 * 页面镜像（方案 B）：每套 = 若干张题目页图片 + 40 题答案 + 音频 section 对应关系。
 * 答案只存在这个服务端模块里，页面拿不到（提交后才在判分结果里回传）。
 */
import type { IeltsPaperAnswerSet, IeltsPaperManifest } from './ieltsPaperTypes.js';

export interface GeneratedPaper {
  paper: IeltsPaperManifest;
  answers: IeltsPaperAnswerSet | null;
}

export const IELTS_PAPERS: readonly GeneratedPaper[] = [
  {
    "paper": {
      "id": "book-04-test-1",
      "book": 4,
      "test": 1,
      "title": "剑桥雅思 4 · Test 1",
      "pdf": "Cambridge-IELTS-04.pdf",
      "pages": [
        {
          "page": 1,
          "file": "p1.jpg",
          "bytes": 106352
        },
        {
          "page": 2,
          "file": "p2.jpg",
          "bytes": 84439
        },
        {
          "page": 3,
          "file": "p3.jpg",
          "bytes": 92682
        },
        {
          "page": 4,
          "file": "p4.jpg",
          "bytes": 77841
        },
        {
          "page": 5,
          "file": "p5.jpg",
          "bytes": 106454
        },
        {
          "page": 6,
          "file": "p6.jpg",
          "bytes": 64394
        },
        {
          "page": 7,
          "file": "p7.jpg",
          "bytes": 86993
        },
        {
          "page": 8,
          "file": "p8.jpg",
          "bytes": 137273
        }
      ],
      "sections": {
        "1": [
          1,
          2
        ],
        "2": [
          3
        ],
        "3": [
          5,
          6
        ],
        "4": [
          8
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-04-test-1",
      "book": 4,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "shopping",
          "a variety of shopping",
          "variety of shopping"
        ],
        "2": [
          "guided tours",
          "guided tour"
        ],
        "3": [
          "more than 12",
          "over 12",
          "more than twelve",
          "12+"
        ],
        "4": [
          "notice board",
          "the notice board",
          "noticeboard"
        ],
        "5": [
          "13th february",
          "13 february",
          "february 13th"
        ],
        "6": [
          "tower of london"
        ],
        "7": [
          "bristol"
        ],
        "8": [
          "american museum",
          "the american museum"
        ],
        "9": [
          "student newspaper",
          "the student newspaper"
        ],
        "10": [
          "yentob"
        ],
        "11": [
          "coal and firewood",
          "firewood and coal",
          "coal firewood",
          "firewood coal"
        ],
        "12": [
          "local craftsmen",
          "local craftsman",
          "craftsmen"
        ],
        "13": [
          "160"
        ],
        "14": [
          "woodside",
          "woodside road"
        ],
        "15": [
          "ticket office"
        ],
        "16": [
          "gift shop"
        ],
        "17": [
          "workshop",
          "main workshop"
        ],
        "18": [
          "showroom"
        ],
        "19": [
          "cafe",
          "café"
        ],
        "20": [
          "cottages",
          "workers cottages"
        ],
        "21": [
          "A"
        ],
        "22": [
          "C"
        ],
        "23": [
          "E"
        ],
        "24": [
          "B"
        ],
        "25": [
          "G"
        ],
        "26": [
          "F"
        ],
        "27": [
          "C"
        ],
        "28": [
          "D"
        ],
        "29": [
          "A"
        ],
        "30": [
          "B"
        ],
        "31": [
          "cities",
          "city",
          "environment"
        ],
        "32": [
          "windy"
        ],
        "33": [
          "humid"
        ],
        "34": [
          "shady",
          "shaded"
        ],
        "35": [
          "dangerous"
        ],
        "36": [
          "leaves"
        ],
        "37": [
          "ground"
        ],
        "38": [
          "reduce",
          "decrease",
          "filter",
          "considerably reduce"
        ],
        "39": [
          "low"
        ],
        "40": [
          "space",
          "room"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-04-test-2",
      "book": 4,
      "test": 2,
      "title": "剑桥雅思 4 · Test 2",
      "pdf": "Cambridge-IELTS-04.pdf",
      "pages": [
        {
          "page": 33,
          "file": "p33.jpg",
          "bytes": 70903
        },
        {
          "page": 34,
          "file": "p34.jpg",
          "bytes": 61175
        },
        {
          "page": 35,
          "file": "p35.jpg",
          "bytes": 61904
        },
        {
          "page": 36,
          "file": "p36.jpg",
          "bytes": 111158
        },
        {
          "page": 37,
          "file": "p37.jpg",
          "bytes": 97114
        },
        {
          "page": 38,
          "file": "p38.jpg",
          "bytes": 93423
        },
        {
          "page": 39,
          "file": "p39.jpg",
          "bytes": 96439
        },
        {
          "page": 40,
          "file": "p40.jpg",
          "bytes": 58875
        },
        {
          "page": 41,
          "file": "p41.jpg",
          "bytes": 85439
        },
        {
          "page": 42,
          "file": "p42.jpg",
          "bytes": 46287
        }
      ],
      "sections": {
        "1": [
          33,
          34,
          35
        ],
        "2": [
          36
        ],
        "3": [
          38,
          39
        ],
        "4": [
          40,
          41,
          42
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-04-test-2",
      "book": 4,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "C"
        ],
        "2": [
          "C"
        ],
        "3": [
          "B"
        ],
        "4": [
          "B"
        ],
        "5": [
          "A"
        ],
        "6": [
          "cathedral"
        ],
        "7": [
          "markets"
        ],
        "8": [
          "gardens"
        ],
        "9": [
          "art gallery"
        ],
        "10": [
          "climb the tower",
          "see the view",
          "climb the tower see the view"
        ],
        "11": [
          "C"
        ],
        "12": [
          "B"
        ],
        "13": [
          "A"
        ],
        "14": [
          "C"
        ],
        "15": [
          "B"
        ],
        "16": [
          "C"
        ],
        "17": [
          "A"
        ],
        "18": [
          "B"
        ],
        "19": [
          "B"
        ],
        "20": [
          "A"
        ],
        "21": [
          "collecting data",
          "gathering data",
          "data collection"
        ],
        "22": [
          "1,500",
          "1500"
        ],
        "23": [
          "5"
        ],
        "24": [
          "3,000 – 4,000",
          "3000-4000",
          "3,000-4,000",
          "3000 4000",
          "3000 to 4000"
        ],
        "25": [
          "B",
          "C"
        ],
        "26": [
          "C",
          "B"
        ],
        "27": [
          "mehta"
        ],
        "28": [
          "survey",
          "research"
        ],
        "29": [
          "london university",
          "london university press"
        ],
        "30": [
          "1988"
        ],
        "31": [
          "C"
        ],
        "32": [
          "A"
        ],
        "33": [
          "mass media",
          "media"
        ],
        "34": [
          "academic circles",
          "academics",
          "researchers"
        ],
        "35": [
          "specialist knowledge",
          "specialized knowledge",
          "specialised knowledge"
        ],
        "36": [
          "unaware"
        ],
        "37": [
          "individual customers",
          "individual consumers",
          "individuals"
        ],
        "38": [
          "illegal profit",
          "illegal profits"
        ],
        "39": [
          "D",
          "E"
        ],
        "40": [
          "E",
          "D"
        ]
      },
      "eitherOrder": [
        [
          25,
          26
        ],
        [
          39,
          40
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-04-test-3",
      "book": 4,
      "test": 3,
      "title": "剑桥雅思 4 · Test 3",
      "pdf": "Cambridge-IELTS-04.pdf",
      "pages": [
        {
          "page": 64,
          "file": "p64.jpg",
          "bytes": 78935
        },
        {
          "page": 65,
          "file": "p65.jpg",
          "bytes": 70747
        },
        {
          "page": 66,
          "file": "p66.jpg",
          "bytes": 61985
        },
        {
          "page": 67,
          "file": "p67.jpg",
          "bytes": 75106
        },
        {
          "page": 68,
          "file": "p68.jpg",
          "bytes": 79121
        },
        {
          "page": 69,
          "file": "p69.jpg",
          "bytes": 93324
        },
        {
          "page": 70,
          "file": "p70.jpg",
          "bytes": 23022
        },
        {
          "page": 71,
          "file": "p71.jpg",
          "bytes": 95819
        },
        {
          "page": 72,
          "file": "p72.jpg",
          "bytes": 85548
        },
        {
          "page": 73,
          "file": "p73.jpg",
          "bytes": 75978
        }
      ],
      "sections": {
        "1": [
          64,
          65
        ],
        "2": [
          66,
          67
        ],
        "3": [
          68,
          69
        ],
        "4": [
          71
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-04-test-3",
      "book": 4,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "1.5 years",
          "1-1/2 years",
          "one and a half years"
        ],
        "2": [
          "forest",
          "forrest"
        ],
        "3": [
          "academic"
        ],
        "4": [
          "thursday"
        ],
        "5": [
          "B"
        ],
        "6": [
          "B"
        ],
        "7": [
          "A"
        ],
        "8": [
          "deposit"
        ],
        "9": [
          "monthly"
        ],
        "10": [
          "telephone",
          "phone"
        ],
        "11": [
          "C"
        ],
        "12": [
          "A"
        ],
        "13": [
          "C"
        ],
        "14": [
          "B"
        ],
        "15": [
          "lighting",
          "lights",
          "light"
        ],
        "16": [
          "adult",
          "adults"
        ],
        "17": [
          "studio theatre",
          "studio theater",
          "the studio theatre"
        ],
        "18": [
          "the whole family",
          "all the family",
          "families"
        ],
        "19": [
          "city gardens",
          "in city gardens",
          "the city gardens",
          "outdoors"
        ],
        "20": [
          "young children",
          "younger children",
          "children"
        ],
        "21": [
          "A"
        ],
        "22": [
          "B"
        ],
        "23": [
          "C"
        ],
        "24": [
          "A"
        ],
        "25": [
          "B"
        ],
        "26": [
          "A"
        ],
        "27": [
          "C"
        ],
        "28": [
          "B"
        ],
        "29": [
          "B"
        ],
        "30": [
          "B"
        ],
        "31": [
          "questionnaire"
        ],
        "32": [
          "approximately 2,000",
          "about 2,000",
          "2000"
        ],
        "33": [
          "education"
        ],
        "34": [
          "halls of residence",
          "living quarters"
        ],
        "35": [
          "traffic, parking",
          "traffic parking",
          "traffic and parking"
        ],
        "36": [
          "lecture rooms",
          "lecture halls"
        ],
        "37": [
          "facilities"
        ],
        "38": [
          "df",
          "fd",
          "d f",
          "f d",
          "d and f",
          "d,f"
        ],
        "39": [
          "B"
        ],
        "40": [
          "ac",
          "ca",
          "a c",
          "c a",
          "a and c",
          "a,c"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-04-test-4",
      "book": 4,
      "test": 4,
      "title": "剑桥雅思 4 · Test 4",
      "pdf": "Cambridge-IELTS-04.pdf",
      "pages": [
        {
          "page": 98,
          "file": "p98.jpg",
          "bytes": 79893
        },
        {
          "page": 99,
          "file": "p99.jpg",
          "bytes": 43622
        },
        {
          "page": 100,
          "file": "p100.jpg",
          "bytes": 90149
        },
        {
          "page": 101,
          "file": "p101.jpg",
          "bytes": 74344
        },
        {
          "page": 102,
          "file": "p102.jpg",
          "bytes": 109320
        },
        {
          "page": 103,
          "file": "p103.jpg",
          "bytes": 68691
        },
        {
          "page": 104,
          "file": "p104.jpg",
          "bytes": 74020
        },
        {
          "page": 105,
          "file": "p105.jpg",
          "bytes": 59538
        },
        {
          "page": 106,
          "file": "p106.jpg",
          "bytes": 44566
        }
      ],
      "sections": {
        "1": [
          98
        ],
        "2": [
          100,
          101
        ],
        "3": [
          102,
          103,
          104
        ],
        "4": [
          105,
          106
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-04-test-4",
      "book": 4,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "college dining room"
        ],
        "2": [
          "office staff"
        ],
        "3": [
          "students"
        ],
        "4": [
          "10th december",
          "10 december",
          "december 10th"
        ],
        "5": [
          "coffee break"
        ],
        "6": [
          "6"
        ],
        "7": [
          "dictionaries"
        ],
        "8": [
          "music"
        ],
        "9": [
          "photos"
        ],
        "10": [
          "speech"
        ],
        "11": [
          "B"
        ],
        "12": [
          "A"
        ],
        "13": [
          "A"
        ],
        "14": [
          "A"
        ],
        "15": [
          "B"
        ],
        "16": [
          "180"
        ],
        "17": [
          "nearest station"
        ],
        "18": [
          "local history"
        ],
        "19": [
          "690"
        ],
        "20": [
          "local walking club",
          "walking club"
        ],
        "21": [
          "20 balloons",
          "twenty balloons"
        ],
        "22": [
          "units of measurement",
          "measurements",
          "measurement units"
        ],
        "23": [
          "rock salt",
          "salt"
        ],
        "24": [
          "crystals"
        ],
        "25": [
          "strings",
          "piece of string"
        ],
        "26": [
          "ordinary white light",
          "white light",
          "light"
        ],
        "27": [
          "H"
        ],
        "28": [
          "B"
        ],
        "29": [
          "E"
        ],
        "30": [
          "C"
        ],
        "31": [
          "795"
        ],
        "32": [
          "tail"
        ],
        "33": [
          "floor"
        ],
        "34": [
          "sense of smell"
        ],
        "35": [
          "A"
        ],
        "36": [
          "A"
        ],
        "37": [
          "B"
        ],
        "38": [
          "B"
        ],
        "39": [
          "B",
          "E"
        ],
        "40": [
          "E",
          "B"
        ]
      },
      "eitherOrder": [
        [
          39,
          40
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-05-test-1",
      "book": 5,
      "test": 1,
      "title": "剑桥雅思 5 · Test 1",
      "pdf": "Cambridge-IELTS-05.pdf",
      "pages": [
        {
          "page": 11,
          "file": "p11.jpg",
          "bytes": 50180
        },
        {
          "page": 12,
          "file": "p12.jpg",
          "bytes": 43790
        },
        {
          "page": 13,
          "file": "p13.jpg",
          "bytes": 64576
        },
        {
          "page": 14,
          "file": "p14.jpg",
          "bytes": 46594
        },
        {
          "page": 15,
          "file": "p15.jpg",
          "bytes": 42854
        },
        {
          "page": 16,
          "file": "p16.jpg",
          "bytes": 88642
        }
      ],
      "sections": {
        "1": [
          11,
          12
        ],
        "2": [
          13
        ],
        "3": [
          14,
          15
        ],
        "4": [
          16
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-05-test-1",
      "book": 5,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "by minibus",
          "a minibus",
          "minibus"
        ],
        "2": [
          "15",
          "15 people"
        ],
        "3": [
          "april 18th",
          "april the 18th",
          "18th april",
          "april 18",
          "18 april"
        ],
        "4": [
          "pallisades"
        ],
        "5": [
          "B"
        ],
        "6": [
          "D"
        ],
        "7": [
          "280"
        ],
        "8": [
          "14"
        ],
        "9": [
          "20%",
          "20"
        ],
        "10": [
          "39745T",
          "39745 t"
        ],
        "11": [
          "move around",
          "move about"
        ],
        "12": [
          "brakes"
        ],
        "13": [
          "fingers"
        ],
        "14": [
          "satisfactory"
        ],
        "15": [
          "put it together",
          "put together"
        ],
        "16": [
          "too wide"
        ],
        "17": [
          "dangerous"
        ],
        "18": [
          "wheels"
        ],
        "19": [
          "the best",
          "best",
          "the best buy",
          "best buy",
          "safe"
        ],
        "20": [
          "sharp"
        ],
        "21": [
          "B"
        ],
        "22": [
          "A"
        ],
        "23": [
          "C"
        ],
        "24": [
          "B"
        ],
        "25": [
          "D"
        ],
        "26": [
          "full-time",
          "full time"
        ],
        "27": [
          "a term",
          "one term"
        ],
        "28": [
          "intensive"
        ],
        "29": [
          "two modules",
          "for two terms",
          "two terms"
        ],
        "30": [
          "a topic",
          "one topic"
        ],
        "31": [
          "politics"
        ],
        "32": [
          "learn"
        ],
        "33": [
          "children's education",
          "their children's education"
        ],
        "34": [
          "a car",
          "car"
        ],
        "35": [
          "nursing care"
        ],
        "36": [
          "crisis"
        ],
        "37": [
          "early twenties"
        ],
        "38": [
          "confidence"
        ],
        "39": [
          "money management"
        ],
        "40": [
          "low-risk investments",
          "low risk investments"
        ]
      },
      "eitherOrder": [
        [
          5,
          6
        ],
        [
          24,
          25
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-05-test-2",
      "book": 5,
      "test": 2,
      "title": "剑桥雅思 5 · Test 2",
      "pdf": "Cambridge-IELTS-05.pdf",
      "pages": [
        {
          "page": 33,
          "file": "p33.jpg",
          "bytes": 70520
        },
        {
          "page": 34,
          "file": "p34.jpg",
          "bytes": 74462
        },
        {
          "page": 35,
          "file": "p35.jpg",
          "bytes": 56031
        },
        {
          "page": 36,
          "file": "p36.jpg",
          "bytes": 85962
        },
        {
          "page": 37,
          "file": "p37.jpg",
          "bytes": 81582
        },
        {
          "page": 38,
          "file": "p38.jpg",
          "bytes": 45956
        }
      ],
      "sections": {
        "1": [
          33
        ],
        "2": [
          34,
          35
        ],
        "3": [
          36
        ],
        "4": [
          37,
          38
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-05-test-2",
      "book": 5,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "passport photos",
          "passport photographs",
          "photos",
          "photographs"
        ],
        "2": [
          "bank statement",
          "a bank statement"
        ],
        "3": [
          "125",
          "125 per year"
        ],
        "4": [
          "8"
        ],
        "5": [
          "1.50",
          "£1.50",
          "1.5"
        ],
        "6": [
          "48"
        ],
        "7": [
          "local papers",
          "local newspapers"
        ],
        "8": [
          "card",
          "cards",
          "a card"
        ],
        "9": [
          "grantingham"
        ],
        "10": [
          "friday"
        ],
        "11": [
          "C"
        ],
        "12": [
          "C"
        ],
        "13": [
          "A"
        ],
        "14": [
          "C"
        ],
        "15": [
          "A"
        ],
        "16": [
          "£75,000",
          "75000",
          "75,000"
        ],
        "17": [
          "computers"
        ],
        "18": [
          "C"
        ],
        "19": [
          "E"
        ],
        "20": [
          "F"
        ],
        "21": [
          "home",
          "student's home"
        ],
        "22": [
          "dinner",
          "have dinner",
          "come to dinner",
          "go to dinner"
        ],
        "23": [
          "technical"
        ],
        "24": [
          "slang"
        ],
        "25": [
          "cooperating",
          "cooperation"
        ],
        "26": [
          "persuading"
        ],
        "27": [
          "editing"
        ],
        "28": [
          "complete"
        ],
        "29": [
          "experiment"
        ],
        "30": [
          "long"
        ],
        "31": [
          "58"
        ],
        "32": [
          "desert"
        ],
        "33": [
          "science"
        ],
        "34": [
          "hospital",
          "small hospital"
        ],
        "35": [
          "ship"
        ],
        "36": [
          "platforms"
        ],
        "37": [
          "3,500",
          "3500"
        ],
        "38": [
          "currents",
          "ocean currents"
        ],
        "39": [
          "pollution",
          "the pollution"
        ],
        "40": [
          "young"
        ]
      },
      "eitherOrder": [
        [
          18,
          19,
          20
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-05-test-3",
      "book": 5,
      "test": 3,
      "title": "剑桥雅思 5 · Test 3",
      "pdf": "Cambridge-IELTS-05.pdf",
      "pages": [
        {
          "page": 56,
          "file": "p56.jpg",
          "bytes": 58384
        },
        {
          "page": 57,
          "file": "p57.jpg",
          "bytes": 24100
        },
        {
          "page": 58,
          "file": "p58.jpg",
          "bytes": 75918
        },
        {
          "page": 59,
          "file": "p59.jpg",
          "bytes": 80130
        },
        {
          "page": 60,
          "file": "p60.jpg",
          "bytes": 78595
        },
        {
          "page": 61,
          "file": "p61.jpg",
          "bytes": 56958
        },
        {
          "page": 62,
          "file": "p62.jpg",
          "bytes": 60418
        }
      ],
      "sections": {
        "1": [
          56,
          57
        ],
        "2": [
          58,
          59
        ],
        "3": [
          60,
          61
        ],
        "4": [
          62
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-05-test-3",
      "book": 5,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "1.4 litres",
          "1.4 liters",
          "1.4"
        ],
        "2": [
          "automatic"
        ],
        "3": [
          "light",
          "sky"
        ],
        "4": [
          "credit"
        ],
        "5": [
          "harries"
        ],
        "6": [
          "dr",
          "doctor"
        ],
        "7": [
          "alton"
        ],
        "8": [
          "messages"
        ],
        "9": [
          "lion"
        ],
        "10": [
          "reasonable"
        ],
        "11": [
          "C"
        ],
        "12": [
          "E"
        ],
        "13": [
          "references"
        ],
        "14": [
          "country"
        ],
        "15": [
          "weather"
        ],
        "16": [
          "C"
        ],
        "17": [
          "C"
        ],
        "18": [
          "A"
        ],
        "19": [
          "B"
        ],
        "20": [
          "C"
        ],
        "21": [
          "5th may",
          "may 5th",
          "5 may"
        ],
        "22": [
          "16th july",
          "friday 16th july",
          "july 16th"
        ],
        "23": [
          "clear",
          "was clear"
        ],
        "24": [
          "outline",
          "course outline",
          "an outline"
        ],
        "25": [
          "2nd half",
          "the 2nd half",
          "second half"
        ],
        "26": [
          "teaching",
          "teachers",
          "standard of teaching"
        ],
        "27": [
          "discussion",
          "group discussion"
        ],
        "28": [
          "handouts"
        ],
        "29": [
          "written work"
        ],
        "30": [
          "student support",
          "support for students"
        ],
        "31": [
          "12.5%",
          "12.5 %",
          "12.5"
        ],
        "32": [
          "incineration plants"
        ],
        "33": [
          "drop-off",
          "drop off"
        ],
        "34": [
          "cooking"
        ],
        "35": [
          "500,000",
          "500000"
        ],
        "36": [
          "roads"
        ],
        "37": [
          "soil conditioner"
        ],
        "38": [
          "containers"
        ],
        "39": [
          "pencils"
        ],
        "40": [
          "business cards"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-05-test-4",
      "book": 5,
      "test": 4,
      "title": "剑桥雅思 5 · Test 4",
      "pdf": "Cambridge-IELTS-05.pdf",
      "pages": [
        {
          "page": 79,
          "file": "p79.jpg",
          "bytes": 71901
        },
        {
          "page": 80,
          "file": "p80.jpg",
          "bytes": 62054
        },
        {
          "page": 81,
          "file": "p81.jpg",
          "bytes": 40207
        },
        {
          "page": 82,
          "file": "p82.jpg",
          "bytes": 69709
        },
        {
          "page": 83,
          "file": "p83.jpg",
          "bytes": 42469
        },
        {
          "page": 84,
          "file": "p84.jpg",
          "bytes": 90999
        },
        {
          "page": 85,
          "file": "p85.jpg",
          "bytes": 43411
        }
      ],
      "sections": {
        "1": [
          79
        ],
        "2": [
          80,
          81
        ],
        "3": [
          82,
          83
        ],
        "4": [
          84,
          85
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-05-test-4",
      "book": 5,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "14 hill road",
          "hill road"
        ],
        "2": [
          "between 9 and 9.30",
          "9-9.30",
          "9 to 9.30"
        ],
        "3": [
          "1 year",
          "one year"
        ],
        "4": [
          "intermediate"
        ],
        "5": [
          "north-west",
          "north west"
        ],
        "6": [
          "vegetarian"
        ],
        "7": [
          "real garden",
          "garden",
          "a real garden"
        ],
        "8": [
          "only guest",
          "the only guest"
        ],
        "9": [
          "100"
        ],
        "10": [
          "23rd march",
          "monday 23rd march",
          "march 23rd"
        ],
        "11": [
          "clubhouse"
        ],
        "12": [
          "picnic"
        ],
        "13": [
          "prizes"
        ],
        "14": [
          "10"
        ],
        "15": [
          "wednesday afternoon",
          "wednesday afternoons"
        ],
        "16": [
          "4"
        ],
        "17": [
          "sunday afternoon",
          "sunday afternoons"
        ],
        "18": [
          "collect fees",
          "collect the fees",
          "collect money",
          "collect the money"
        ],
        "19": [
          "send newsletter",
          "send out the newsletter",
          "send the newsletter",
          "send newsletters"
        ],
        "20": [
          "supervise teams",
          "supervise the teams"
        ],
        "21": [
          "sales"
        ],
        "22": [
          "competition"
        ],
        "23": [
          "interest rates",
          "rates of interest"
        ],
        "24": [
          "training"
        ],
        "25": [
          "A"
        ],
        "26": [
          "B"
        ],
        "27": [
          "A"
        ],
        "28": [
          "C"
        ],
        "29": [
          "B"
        ],
        "30": [
          "D"
        ],
        "31": [
          "B"
        ],
        "32": [
          "A"
        ],
        "33": [
          "A"
        ],
        "34": [
          "C"
        ],
        "35": [
          "A"
        ],
        "36": [
          "B"
        ],
        "37": [
          "B"
        ],
        "38": [
          "A"
        ],
        "39": [
          "B"
        ],
        "40": [
          "C"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-06-test-1",
      "book": 6,
      "test": 1,
      "title": "剑桥雅思 6 · Test 1",
      "pdf": "Cambridge-IELTS-06.pdf",
      "pages": [
        {
          "page": 11,
          "file": "p11.jpg",
          "bytes": 60010
        },
        {
          "page": 12,
          "file": "p12.jpg",
          "bytes": 117658
        },
        {
          "page": 13,
          "file": "p13.jpg",
          "bytes": 54017
        },
        {
          "page": 14,
          "file": "p14.jpg",
          "bytes": 41997
        },
        {
          "page": 15,
          "file": "p15.jpg",
          "bytes": 92748
        },
        {
          "page": 16,
          "file": "p16.jpg",
          "bytes": 48396
        },
        {
          "page": 17,
          "file": "p17.jpg",
          "bytes": 94277
        },
        {
          "page": 18,
          "file": "p18.jpg",
          "bytes": 37094
        }
      ],
      "sections": {
        "1": [
          11,
          12
        ],
        "2": [
          13,
          14
        ],
        "3": [
          15,
          16
        ],
        "4": [
          17,
          18
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-06-test-1",
      "book": 6,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "keep-fit",
          "keep fit",
          "keep-fit studio",
          "a keep-fit studio"
        ],
        "2": [
          "swimming"
        ],
        "3": [
          "yoga",
          "yoga classes"
        ],
        "4": [
          "salad bar",
          "a salad bar"
        ],
        "5": [
          "500"
        ],
        "6": [
          "1"
        ],
        "7": [
          "10 am, 4.30 pm",
          "10am, 4.30pm",
          "10 am 4.30 pm",
          "10 am and 4.30 pm",
          "10, 4.30"
        ],
        "8": [
          "180"
        ],
        "9": [
          "assessment"
        ],
        "10": [
          "kynchley"
        ],
        "11": [
          "B"
        ],
        "12": [
          "G"
        ],
        "13": [
          "C"
        ],
        "14": [
          "A"
        ],
        "15": [
          "E"
        ],
        "16": [
          "D"
        ],
        "17": [
          "october 19th",
          "19th",
          "the 19th",
          "19 october",
          "october the 19th"
        ],
        "18": [
          "7"
        ],
        "19": [
          "monday, thursday",
          "monday thursday",
          "monday and thursday"
        ],
        "20": [
          "18"
        ],
        "21": [
          "A"
        ],
        "22": [
          "in advance"
        ],
        "23": [
          "nursery"
        ],
        "24": [
          "annual fee"
        ],
        "25": [
          "tutor"
        ],
        "26": [
          "laptops",
          "printers"
        ],
        "27": [
          "printers",
          "laptops"
        ],
        "28": [
          "report writing"
        ],
        "29": [
          "marketing"
        ],
        "30": [
          "individual"
        ],
        "31": [
          "feed"
        ],
        "32": [
          "metal",
          "leather"
        ],
        "33": [
          "restrictions"
        ],
        "34": [
          "ships"
        ],
        "35": [
          "england"
        ],
        "36": [
          "built"
        ],
        "37": [
          "poverty"
        ],
        "38": [
          "C"
        ],
        "39": [
          "E"
        ],
        "40": [
          "F"
        ]
      },
      "eitherOrder": [
        [
          26,
          27
        ],
        [
          38,
          39,
          40
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-06-test-2",
      "book": 6,
      "test": 2,
      "title": "剑桥雅思 6 · Test 2",
      "pdf": "Cambridge-IELTS-06.pdf",
      "pages": [
        {
          "page": 34,
          "file": "p34.jpg",
          "bytes": 58622
        },
        {
          "page": 35,
          "file": "p35.jpg",
          "bytes": 56322
        },
        {
          "page": 36,
          "file": "p36.jpg",
          "bytes": 98980
        },
        {
          "page": 37,
          "file": "p37.jpg",
          "bytes": 31540
        },
        {
          "page": 38,
          "file": "p38.jpg",
          "bytes": 135238
        },
        {
          "page": 39,
          "file": "p39.jpg",
          "bytes": 100609
        },
        {
          "page": 40,
          "file": "p40.jpg",
          "bytes": 34817
        }
      ],
      "sections": {
        "1": [
          34,
          35
        ],
        "2": [
          36,
          37
        ],
        "3": [
          38
        ],
        "4": [
          39,
          40
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-06-test-2",
      "book": 6,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "8"
        ],
        "2": [
          "tamer",
          "in tamer",
          "on tamer"
        ],
        "3": [
          "green button"
        ],
        "4": [
          "library"
        ],
        "5": [
          "education department"
        ],
        "6": [
          "castles"
        ],
        "7": [
          "old clothes"
        ],
        "8": [
          "bottle tops"
        ],
        "9": [
          "undersea worlds"
        ],
        "10": [
          "silver paper"
        ],
        "11": [
          "king street"
        ],
        "12": [
          "central"
        ],
        "13": [
          "half hour",
          "30 minutes",
          "half an hour"
        ],
        "14": [
          "refreshments"
        ],
        "15": [
          "10.15",
          "10:15"
        ],
        "16": [
          "advance"
        ],
        "17": [
          "seat reservations",
          "reservations"
        ],
        "18": [
          "C"
        ],
        "19": [
          "D"
        ],
        "20": [
          "G"
        ],
        "21": [
          "catalogue",
          "catalogues",
          "catalog",
          "catalogs"
        ],
        "22": [
          "computer centre",
          "computer center"
        ],
        "23": [
          "checklist"
        ],
        "24": [
          "teaching experience"
        ],
        "25": [
          "classroom"
        ],
        "26": [
          "review"
        ],
        "27": [
          "schools"
        ],
        "28": [
          "2000",
          "the year 2000"
        ],
        "29": [
          "end of term"
        ],
        "30": [
          "research"
        ],
        "31": [
          "A"
        ],
        "32": [
          "B"
        ],
        "33": [
          "C"
        ],
        "34": [
          "A"
        ],
        "35": [
          "A"
        ],
        "36": [
          "C"
        ],
        "37": [
          "A"
        ],
        "38": [
          "great train robbery"
        ],
        "39": [
          "sound effects"
        ],
        "40": [
          "poor sound quality"
        ]
      },
      "eitherOrder": [
        [
          18,
          19,
          20
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-06-test-3",
      "book": 6,
      "test": 3,
      "title": "剑桥雅思 6 · Test 3",
      "pdf": "Cambridge-IELTS-06.pdf",
      "pages": [
        {
          "page": 56,
          "file": "p56.jpg",
          "bytes": 67537
        },
        {
          "page": 57,
          "file": "p57.jpg",
          "bytes": 37127
        },
        {
          "page": 58,
          "file": "p58.jpg",
          "bytes": 58610
        },
        {
          "page": 59,
          "file": "p59.jpg",
          "bytes": 63569
        },
        {
          "page": 60,
          "file": "p60.jpg",
          "bytes": 48759
        },
        {
          "page": 61,
          "file": "p61.jpg",
          "bytes": 61553
        },
        {
          "page": 62,
          "file": "p62.jpg",
          "bytes": 98480
        },
        {
          "page": 63,
          "file": "p63.jpg",
          "bytes": 61196
        }
      ],
      "sections": {
        "1": [
          56,
          57
        ],
        "2": [
          58,
          59
        ],
        "3": [
          60,
          61
        ],
        "4": [
          62,
          63
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-06-test-3",
      "book": 6,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "select"
        ],
        "2": [
          "27.01.1973",
          "27 01 1973",
          "27/01/1973"
        ],
        "3": [
          "15 riverside"
        ],
        "4": [
          "2 weeks",
          "two weeks"
        ],
        "5": [
          "616295"
        ],
        "6": [
          "engineer"
        ],
        "7": [
          "mother"
        ],
        "8": [
          "2,000",
          "2000"
        ],
        "9": [
          "month"
        ],
        "10": [
          "internet"
        ],
        "11": [
          "C"
        ],
        "12": [
          "A"
        ],
        "13": [
          "C"
        ],
        "14": [
          "H"
        ],
        "15": [
          "F"
        ],
        "16": [
          "B"
        ],
        "17": [
          "D"
        ],
        "18": [
          "field"
        ],
        "19": [
          "footbridge"
        ],
        "20": [
          "viewpoint"
        ],
        "21": [
          "entertainment industry"
        ],
        "22": [
          "telephone interviews"
        ],
        "23": [
          "30",
          "thirty"
        ],
        "24": [
          "male and female"
        ],
        "25": [
          "jazz"
        ],
        "26": [
          "classical"
        ],
        "27": [
          "concerts"
        ],
        "28": [
          "department stores"
        ],
        "29": [
          "club"
        ],
        "30": [
          "opera house"
        ],
        "31": [
          "C"
        ],
        "32": [
          "A"
        ],
        "33": [
          "A"
        ],
        "34": [
          "B"
        ],
        "35": [
          "people"
        ],
        "36": [
          "water",
          "sand"
        ],
        "37": [
          "scotland"
        ],
        "38": [
          "outside"
        ],
        "39": [
          "local"
        ],
        "40": [
          "tops"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-06-test-4",
      "book": 6,
      "test": 4,
      "title": "剑桥雅思 6 · Test 4",
      "pdf": "Cambridge-IELTS-06.pdf",
      "pages": [
        {
          "page": 79,
          "file": "p79.jpg",
          "bytes": 65528
        },
        {
          "page": 80,
          "file": "p80.jpg",
          "bytes": 43682
        },
        {
          "page": 81,
          "file": "p81.jpg",
          "bytes": 123234
        },
        {
          "page": 82,
          "file": "p82.jpg",
          "bytes": 85316
        },
        {
          "page": 83,
          "file": "p83.jpg",
          "bytes": 45184
        },
        {
          "page": 84,
          "file": "p84.jpg",
          "bytes": 51764
        },
        {
          "page": 85,
          "file": "p85.jpg",
          "bytes": 55293
        }
      ],
      "sections": {
        "1": [
          79
        ],
        "2": [
          80,
          81
        ],
        "3": [
          82,
          83
        ],
        "4": [
          84,
          85
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-06-test-4",
      "book": 6,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "75"
        ],
        "2": [
          "cheque",
          "check"
        ],
        "3": [
          "15"
        ],
        "4": [
          "25"
        ],
        "5": [
          "10 minutes",
          "10 minute",
          "10 mins",
          "10 min"
        ],
        "6": [
          "conference pack"
        ],
        "7": [
          "south"
        ],
        "8": [
          "library"
        ],
        "9": [
          "5"
        ],
        "10": [
          "21a",
          "21 a"
        ],
        "11": [
          "D"
        ],
        "12": [
          "A"
        ],
        "13": [
          "C"
        ],
        "14": [
          "tax"
        ],
        "15": [
          "security"
        ],
        "16": [
          "ground floor"
        ],
        "17": [
          "lecture room 311"
        ],
        "18": [
          "safety at work"
        ],
        "19": [
          "main hall"
        ],
        "20": [
          "team leaders"
        ],
        "21": [
          "reference"
        ],
        "22": [
          "textbooks"
        ],
        "23": [
          "secondary"
        ],
        "24": [
          "primary"
        ],
        "25": [
          "back"
        ],
        "26": [
          "overdue books",
          "overdue ones",
          "overdue books ones"
        ],
        "27": [
          "7 working days",
          "seven working days"
        ],
        "28": [
          "C"
        ],
        "29": [
          "E"
        ],
        "30": [
          "F"
        ],
        "31": [
          "B"
        ],
        "32": [
          "A"
        ],
        "33": [
          "B"
        ],
        "34": [
          "C"
        ],
        "35": [
          "1450",
          "1,450"
        ],
        "36": [
          "disease"
        ],
        "37": [
          "prince",
          "wealthy prince"
        ],
        "38": [
          "diet"
        ],
        "39": [
          "attack humans"
        ],
        "40": [
          "leadership"
        ]
      },
      "eitherOrder": [
        [
          28,
          29,
          30
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-07-test-1",
      "book": 7,
      "test": 1,
      "title": "剑桥雅思 7 · Test 1",
      "pdf": "Cambridge-IELTS-07.pdf",
      "pages": [
        {
          "page": 14,
          "file": "p14.jpg",
          "bytes": 79667
        },
        {
          "page": 15,
          "file": "p15.jpg",
          "bytes": 60756
        },
        {
          "page": 16,
          "file": "p16.jpg",
          "bytes": 81725
        },
        {
          "page": 17,
          "file": "p17.jpg",
          "bytes": 50949
        },
        {
          "page": 18,
          "file": "p18.jpg",
          "bytes": 72884
        },
        {
          "page": 19,
          "file": "p19.jpg",
          "bytes": 96798
        },
        {
          "page": 20,
          "file": "p20.jpg",
          "bytes": 86320
        },
        {
          "page": 21,
          "file": "p21.jpg",
          "bytes": 53167
        }
      ],
      "sections": {
        "1": [
          14,
          15
        ],
        "2": [
          16,
          17
        ],
        "3": [
          18,
          19
        ],
        "4": [
          20,
          21
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-07-test-1",
      "book": 7,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "taxi",
          "cab",
          "a taxi",
          "a cab"
        ],
        "2": [
          "city centre",
          "city center"
        ],
        "3": [
          "wait"
        ],
        "4": [
          "door-to-door",
          "door to door"
        ],
        "5": [
          "reserve",
          "reserve a seat"
        ],
        "6": [
          "17th october",
          "17 october",
          "the 17th of october",
          "october 17th"
        ],
        "7": [
          "12.30",
          "12:30"
        ],
        "8": [
          "thomson"
        ],
        "9": [
          "ac 936",
          "ac936"
        ],
        "10": [
          "3303 8450 2045 6837"
        ],
        "11": [
          "B"
        ],
        "12": [
          "A"
        ],
        "13": [
          "B"
        ],
        "14": [
          "C"
        ],
        "15": [
          "C"
        ],
        "16": [
          "A"
        ],
        "17": [
          "C"
        ],
        "18": [
          "A"
        ],
        "19": [
          "C"
        ],
        "20": [
          "B"
        ],
        "21": [
          "attitude",
          "attitudes"
        ],
        "22": [
          "gender",
          "sex"
        ],
        "23": [
          "creativity",
          "creativeness"
        ],
        "24": [
          "A"
        ],
        "25": [
          "B"
        ],
        "26": [
          "A"
        ],
        "27": [
          "B"
        ],
        "28": [
          "culture"
        ],
        "29": [
          "profit",
          "profits"
        ],
        "30": [
          "stress",
          "strain"
        ],
        "31": [
          "april"
        ],
        "32": [
          "children"
        ],
        "33": [
          "repeated"
        ],
        "34": [
          "human"
        ],
        "35": [
          "magic"
        ],
        "36": [
          "distance"
        ],
        "37": [
          "culture"
        ],
        "38": [
          "fire",
          "fires"
        ],
        "39": [
          "touching"
        ],
        "40": [
          "intact"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-07-test-2",
      "book": 7,
      "test": 2,
      "title": "剑桥雅思 7 · Test 2",
      "pdf": "Cambridge-IELTS-07.pdf",
      "pages": [
        {
          "page": 37,
          "file": "p37.jpg",
          "bytes": 93617
        },
        {
          "page": 38,
          "file": "p38.jpg",
          "bytes": 52634
        },
        {
          "page": 39,
          "file": "p39.jpg",
          "bytes": 97087
        },
        {
          "page": 40,
          "file": "p40.jpg",
          "bytes": 107350
        },
        {
          "page": 41,
          "file": "p41.jpg",
          "bytes": 77480
        },
        {
          "page": 42,
          "file": "p42.jpg",
          "bytes": 119062
        },
        {
          "page": 43,
          "file": "p43.jpg",
          "bytes": 70582
        }
      ],
      "sections": {
        "1": [
          37
        ],
        "2": [
          38,
          39
        ],
        "3": [
          40,
          41
        ],
        "4": [
          42,
          43
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-07-test-2",
      "book": 7,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "27 bank road"
        ],
        "2": [
          "dentist",
          "a dentist"
        ],
        "3": [
          "sable"
        ],
        "4": [
          "northern star"
        ],
        "5": [
          "stolen"
        ],
        "6": [
          "paynter"
        ],
        "7": [
          "brother-in-law",
          "brother in law"
        ],
        "8": [
          "travelling to work",
          "traveling to work",
          "travel to work",
          "travelling work",
          "travel to work"
        ],
        "9": [
          "red flag"
        ],
        "10": [
          "450"
        ],
        "11": [
          "city bridge"
        ],
        "12": [
          "newtown"
        ],
        "13": [
          "6.30",
          "6:30"
        ],
        "14": [
          "garden",
          "formal garden"
        ],
        "15": [
          "restaurant",
          "tower restaurant"
        ],
        "16": [
          "view",
          "views"
        ],
        "17": [
          "history"
        ],
        "18": [
          "7 screen"
        ],
        "19": [
          "every 20 minutes"
        ],
        "20": [
          "central station",
          "from central station"
        ],
        "21": [
          "B"
        ],
        "22": [
          "A"
        ],
        "23": [
          "C"
        ],
        "24": [
          "B"
        ],
        "25": [
          "A"
        ],
        "26": [
          "B"
        ],
        "27": [
          "1882 to 1883",
          "1882-1883",
          "1882 1883",
          "1882 to 83",
          "1882-83"
        ],
        "28": [
          "signed"
        ],
        "29": [
          "A"
        ],
        "30": [
          "D"
        ],
        "31": [
          "C"
        ],
        "32": [
          "B"
        ],
        "33": [
          "C"
        ],
        "34": [
          "A"
        ],
        "35": [
          "A"
        ],
        "36": [
          "2 directions",
          "two directions"
        ],
        "37": [
          "confident"
        ],
        "38": [
          "vision"
        ],
        "39": [
          "corrections"
        ],
        "40": [
          "balance"
        ]
      },
      "eitherOrder": [
        [
          29,
          30
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-07-test-3",
      "book": 7,
      "test": 3,
      "title": "剑桥雅思 7 · Test 3",
      "pdf": "Cambridge-IELTS-07.pdf",
      "pages": [
        {
          "page": 60,
          "file": "p60.jpg",
          "bytes": 84170
        },
        {
          "page": 61,
          "file": "p61.jpg",
          "bytes": 67392
        },
        {
          "page": 62,
          "file": "p62.jpg",
          "bytes": 91877
        },
        {
          "page": 63,
          "file": "p63.jpg",
          "bytes": 70434
        },
        {
          "page": 64,
          "file": "p64.jpg",
          "bytes": 45326
        },
        {
          "page": 65,
          "file": "p65.jpg",
          "bytes": 107567
        },
        {
          "page": 66,
          "file": "p66.jpg",
          "bytes": 54799
        },
        {
          "page": 67,
          "file": "p67.jpg",
          "bytes": 82659
        }
      ],
      "sections": {
        "1": [
          60,
          61
        ],
        "2": [
          62,
          63
        ],
        "3": [
          64,
          65
        ],
        "4": [
          66,
          67
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-07-test-3",
      "book": 7,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "business"
        ],
        "2": [
          "third"
        ],
        "3": [
          "sports centre",
          "sport centre",
          "sports center",
          "sport center"
        ],
        "4": [
          "cleaner",
          "a cleaner"
        ],
        "5": [
          "library"
        ],
        "6": [
          "international house"
        ],
        "7": [
          "b659"
        ],
        "8": [
          "office assistant",
          "an office assistant"
        ],
        "9": [
          "answer the phone",
          "answer phone"
        ],
        "10": [
          "11.30",
          "11:30"
        ],
        "11": [
          "B"
        ],
        "12": [
          "C"
        ],
        "13": [
          "A"
        ],
        "14": [
          "C"
        ],
        "15": [
          "B"
        ],
        "16": [
          "A"
        ],
        "17": [
          "forest"
        ],
        "18": [
          "temple"
        ],
        "19": [
          "waterfall"
        ],
        "20": [
          "village"
        ],
        "21": [
          "cigar"
        ],
        "22": [
          "13 countries",
          "13 different countries",
          "thirteen countries"
        ],
        "23": [
          "activated"
        ],
        "24": [
          "50 km",
          "50 kms",
          "50 kilometres",
          "50 kilometers"
        ],
        "25": [
          "temperature"
        ],
        "26": [
          "A"
        ],
        "27": [
          "C"
        ],
        "28": [
          "A"
        ],
        "29": [
          "B"
        ],
        "30": [
          "C"
        ],
        "31": [
          "B"
        ],
        "32": [
          "B"
        ],
        "33": [
          "A"
        ],
        "34": [
          "C"
        ],
        "35": [
          "business"
        ],
        "36": [
          "kitchen"
        ],
        "37": [
          "world"
        ],
        "38": [
          "escape"
        ],
        "39": [
          "baby"
        ],
        "40": [
          "chocolate"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-07-test-4",
      "book": 7,
      "test": 4,
      "title": "剑桥雅思 7 · Test 4",
      "pdf": "Cambridge-IELTS-07.pdf",
      "pages": [
        {
          "page": 85,
          "file": "p85.jpg",
          "bytes": 88202
        },
        {
          "page": 86,
          "file": "p86.jpg",
          "bytes": 49303
        },
        {
          "page": 87,
          "file": "p87.jpg",
          "bytes": 57091
        },
        {
          "page": 88,
          "file": "p88.jpg",
          "bytes": 110304
        },
        {
          "page": 89,
          "file": "p89.jpg",
          "bytes": 75683
        },
        {
          "page": 90,
          "file": "p90.jpg",
          "bytes": 58482
        },
        {
          "page": 91,
          "file": "p91.jpg",
          "bytes": 71310
        },
        {
          "page": 92,
          "file": "p92.jpg",
          "bytes": 83021
        }
      ],
      "sections": {
        "1": [
          85,
          86
        ],
        "2": [
          87,
          88
        ],
        "3": [
          89,
          90
        ],
        "4": [
          91,
          92
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-07-test-4",
      "book": 7,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "keiko"
        ],
        "2": [
          "jo6337"
        ],
        "3": [
          "4 months",
          "four months"
        ],
        "4": [
          "advanced english studies",
          "advanced english",
          "english studies",
          "advanced english study"
        ],
        "5": [
          "young children",
          "children"
        ],
        "6": [
          "pets"
        ],
        "7": [
          "seafood"
        ],
        "8": [
          "tennis"
        ],
        "9": [
          "trains",
          "the train",
          "train"
        ],
        "10": [
          "this afternoon",
          "that afternoon"
        ],
        "11": [
          "C"
        ],
        "12": [
          "B"
        ],
        "13": [
          "A"
        ],
        "14": [
          "B"
        ],
        "15": [
          "car park"
        ],
        "16": [
          "rose garden"
        ],
        "17": [
          "cafe",
          "café"
        ],
        "18": [
          "cycling"
        ],
        "19": [
          "biology lesson"
        ],
        "20": [
          "viewing shelter"
        ],
        "21": [
          "5"
        ],
        "22": [
          "assessed"
        ],
        "23": [
          "A"
        ],
        "24": [
          "B"
        ],
        "25": [
          "A"
        ],
        "26": [
          "C"
        ],
        "27": [
          "media room"
        ],
        "28": [
          "resources room"
        ],
        "29": [
          "embassy"
        ],
        "30": [
          "statistics",
          "stats"
        ],
        "31": [
          "B"
        ],
        "32": [
          "C"
        ],
        "33": [
          "A"
        ],
        "34": [
          "water"
        ],
        "35": [
          "meat"
        ],
        "36": [
          "cheese"
        ],
        "37": [
          "5th",
          "new taste",
          "5th new taste"
        ],
        "38": [
          "common"
        ],
        "39": [
          "bitterness"
        ],
        "40": [
          "minerals"
        ]
      },
      "eitherOrder": [
        [
          35,
          36
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-08-test-1",
      "book": 8,
      "test": 1,
      "title": "剑桥雅思 8 · Test 1",
      "pdf": "Cambridge-IELTS-08.pdf",
      "pages": [
        {
          "page": 9,
          "file": "p9.jpg",
          "bytes": 105443
        },
        {
          "page": 10,
          "file": "p10.jpg",
          "bytes": 165947
        },
        {
          "page": 11,
          "file": "p11.jpg",
          "bytes": 156594
        },
        {
          "page": 12,
          "file": "p12.jpg",
          "bytes": 71896
        },
        {
          "page": 13,
          "file": "p13.jpg",
          "bytes": 165813
        },
        {
          "page": 14,
          "file": "p14.jpg",
          "bytes": 120901
        },
        {
          "page": 15,
          "file": "p15.jpg",
          "bytes": 178174
        },
        {
          "page": 16,
          "file": "p16.jpg",
          "bytes": 106329
        }
      ],
      "sections": {
        "1": [
          9,
          10
        ],
        "2": [
          11,
          12
        ],
        "3": [
          13,
          14
        ],
        "4": [
          15,
          16
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-08-test-1",
      "book": 8,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "C"
        ],
        "2": [
          "B"
        ],
        "3": [
          "48 north avenue"
        ],
        "4": [
          "ws6 2yh",
          "ws62yh"
        ],
        "5": [
          "01674 553242",
          "01674553242"
        ],
        "6": [
          "drink",
          "drinks",
          "refreshment",
          "refreshments",
          "free drink",
          "free drinks"
        ],
        "7": [
          "pianist",
          "piano player",
          "the pianist",
          "a pianist"
        ],
        "8": [
          "10.50",
          "10:50"
        ],
        "9": [
          "4"
        ],
        "10": [
          "50%",
          "50"
        ],
        "11": [
          "1.30",
          "1:30"
        ],
        "12": [
          "25 december",
          "christmas day",
          "december 25"
        ],
        "13": [
          "car-park",
          "car park",
          "parking lot"
        ],
        "14": [
          "45"
        ],
        "15": [
          "tables",
          "some tables"
        ],
        "16": [
          "C"
        ],
        "17": [
          "F"
        ],
        "18": [
          "G"
        ],
        "19": [
          "B"
        ],
        "20": [
          "E"
        ],
        "21": [
          "A"
        ],
        "22": [
          "C"
        ],
        "23": [
          "A"
        ],
        "24": [
          "B"
        ],
        "25": [
          "B"
        ],
        "26": [
          "C"
        ],
        "27": [
          "F"
        ],
        "28": [
          "12,000",
          "12000"
        ],
        "29": [
          "horses"
        ],
        "30": [
          "caves"
        ],
        "31": [
          "surface"
        ],
        "32": [
          "environment"
        ],
        "33": [
          "impact",
          "impacts",
          "effect",
          "effects"
        ],
        "34": [
          "urban"
        ],
        "35": [
          "problems"
        ],
        "36": [
          "images"
        ],
        "37": [
          "patterns"
        ],
        "38": [
          "distortion",
          "distortions"
        ],
        "39": [
          "traffic"
        ],
        "40": [
          "weather"
        ]
      },
      "eitherOrder": [
        [
          16,
          17,
          18
        ],
        [
          19,
          20
        ],
        [
          25,
          26,
          27
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-08-test-2",
      "book": 8,
      "test": 2,
      "title": "剑桥雅思 8 · Test 2",
      "pdf": "Cambridge-IELTS-08.pdf",
      "pages": [
        {
          "page": 32,
          "file": "p32.jpg",
          "bytes": 118571
        },
        {
          "page": 33,
          "file": "p33.jpg",
          "bytes": 177955
        },
        {
          "page": 34,
          "file": "p34.jpg",
          "bytes": 155453
        },
        {
          "page": 35,
          "file": "p35.jpg",
          "bytes": 151978
        },
        {
          "page": 36,
          "file": "p36.jpg",
          "bytes": 151398
        },
        {
          "page": 37,
          "file": "p37.jpg",
          "bytes": 143056
        },
        {
          "page": 38,
          "file": "p38.jpg",
          "bytes": 224421
        },
        {
          "page": 39,
          "file": "p39.jpg",
          "bytes": 131569
        }
      ],
      "sections": {
        "1": [
          32,
          33
        ],
        "2": [
          34,
          35
        ],
        "3": [
          36,
          37
        ],
        "4": [
          38,
          39
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-08-test-2",
      "book": 8,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "milperra",
          "mliperra"
        ],
        "2": [
          "first class movers"
        ],
        "3": [
          "28 november"
        ],
        "4": [
          "screen"
        ],
        "5": [
          "bathroom"
        ],
        "6": [
          "door"
        ],
        "7": [
          "140"
        ],
        "8": [
          "leg"
        ],
        "9": [
          "plates"
        ],
        "10": [
          "60"
        ],
        "11": [
          "B"
        ],
        "12": [
          "forest",
          "the forest"
        ],
        "13": [
          "fish farm",
          "fish farms"
        ],
        "14": [
          "market garden"
        ],
        "15": [
          "C"
        ],
        "16": [
          "A"
        ],
        "17": [
          "C"
        ],
        "18": [
          "B"
        ],
        "19": [
          "C"
        ],
        "20": [
          "A"
        ],
        "21": [
          "A"
        ],
        "22": [
          "B"
        ],
        "23": [
          "C"
        ],
        "24": [
          "A"
        ],
        "25": [
          "insects"
        ],
        "26": [
          "feeding",
          "eating"
        ],
        "27": [
          "laboratory"
        ],
        "28": [
          "water"
        ],
        "29": [
          "wings"
        ],
        "30": [
          "reliable",
          "accurate"
        ],
        "31": [
          "B"
        ],
        "32": [
          "B"
        ],
        "33": [
          "A"
        ],
        "34": [
          "A"
        ],
        "35": [
          "C"
        ],
        "36": [
          "C"
        ],
        "37": [
          "B"
        ],
        "38": [
          "F"
        ],
        "39": [
          "D"
        ],
        "40": [
          "C"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-08-test-3",
      "book": 8,
      "test": 3,
      "title": "剑桥雅思 8 · Test 3",
      "pdf": "Cambridge-IELTS-08.pdf",
      "pages": [
        {
          "page": 55,
          "file": "p55.jpg",
          "bytes": 117756
        },
        {
          "page": 56,
          "file": "p56.jpg",
          "bytes": 154595
        },
        {
          "page": 57,
          "file": "p57.jpg",
          "bytes": 70151
        },
        {
          "page": 58,
          "file": "p58.jpg",
          "bytes": 135038
        },
        {
          "page": 59,
          "file": "p59.jpg",
          "bytes": 159960
        },
        {
          "page": 60,
          "file": "p60.jpg",
          "bytes": 188855
        },
        {
          "page": 61,
          "file": "p61.jpg",
          "bytes": 95914
        },
        {
          "page": 62,
          "file": "p62.jpg",
          "bytes": 171070
        },
        {
          "page": 63,
          "file": "p63.jpg",
          "bytes": 144669
        }
      ],
      "sections": {
        "1": [
          55,
          56,
          57
        ],
        "2": [
          58,
          59
        ],
        "3": [
          60,
          61
        ],
        "4": [
          62,
          63
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-08-test-3",
      "book": 8,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "central"
        ],
        "2": [
          "600"
        ],
        "3": [
          "2 year",
          "2 years",
          "two years",
          "2 year(s)"
        ],
        "4": [
          "garage"
        ],
        "5": [
          "garden"
        ],
        "6": [
          "study"
        ],
        "7": [
          "noisy"
        ],
        "8": [
          "595"
        ],
        "9": [
          "B"
        ],
        "10": [
          "E"
        ],
        "11": [
          "classical music",
          "classical concerts",
          "music concerts",
          "concerts"
        ],
        "12": [
          "bookshop",
          "bookstore"
        ],
        "13": [
          "planned"
        ],
        "14": [
          "1983",
          "the 1980s",
          "1980s"
        ],
        "15": [
          "city council"
        ],
        "16": [
          "363"
        ],
        "17": [
          "garden hall",
          "the garden hall"
        ],
        "18": [
          "three lives"
        ],
        "19": [
          "4.50",
          "£4.50"
        ],
        "20": [
          "faces of china"
        ],
        "21": [
          "C"
        ],
        "22": [
          "C"
        ],
        "23": [
          "A"
        ],
        "24": [
          "B"
        ],
        "25": [
          "C"
        ],
        "26": [
          "A"
        ],
        "27": [
          "C"
        ],
        "28": [
          "A"
        ],
        "29": [
          "B"
        ],
        "30": [
          "C"
        ],
        "31": [
          "B"
        ],
        "32": [
          "B"
        ],
        "33": [
          "B"
        ],
        "34": [
          "A"
        ],
        "35": [
          "combination",
          "system"
        ],
        "36": [
          "safety"
        ],
        "37": [
          "attitude",
          "attitudes"
        ],
        "38": [
          "control",
          "controls"
        ],
        "39": [
          "factory",
          "factories"
        ],
        "40": [
          "skills"
        ]
      },
      "eitherOrder": [
        [
          9,
          10
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-08-test-4",
      "book": 8,
      "test": 4,
      "title": "剑桥雅思 8 · Test 4",
      "pdf": "Cambridge-IELTS-08.pdf",
      "pages": [
        {
          "page": 80,
          "file": "p80.jpg",
          "bytes": 158465
        },
        {
          "page": 81,
          "file": "p81.jpg",
          "bytes": 112987
        },
        {
          "page": 82,
          "file": "p82.jpg",
          "bytes": 227005
        },
        {
          "page": 83,
          "file": "p83.jpg",
          "bytes": 216211
        },
        {
          "page": 84,
          "file": "p84.jpg",
          "bytes": 141098
        },
        {
          "page": 85,
          "file": "p85.jpg",
          "bytes": 110854
        },
        {
          "page": 86,
          "file": "p86.jpg",
          "bytes": 155347
        }
      ],
      "sections": {
        "1": [
          80
        ],
        "2": [
          81,
          82
        ],
        "3": [
          83,
          84
        ],
        "4": [
          85,
          86
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-08-test-4",
      "book": 8,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "waiter",
          "waiters",
          "waiter(s)"
        ],
        "2": [
          "day off"
        ],
        "3": [
          "break"
        ],
        "4": [
          "meal",
          "free meal"
        ],
        "5": [
          "dark",
          "dark coloured",
          "dark colored"
        ],
        "6": [
          "jacket"
        ],
        "7": [
          "28 june"
        ],
        "8": [
          "urwin"
        ],
        "9": [
          "12.00",
          "noon",
          "mid-day",
          "midday",
          "12.00 pm"
        ],
        "10": [
          "reference"
        ],
        "11": [
          "A"
        ],
        "12": [
          "B"
        ],
        "13": [
          "B"
        ],
        "14": [
          "C"
        ],
        "15": [
          "D"
        ],
        "16": [
          "G"
        ],
        "17": [
          "B"
        ],
        "18": [
          "F"
        ],
        "19": [
          "A"
        ],
        "20": [
          "E"
        ],
        "21": [
          "B"
        ],
        "22": [
          "E"
        ],
        "23": [
          "A"
        ],
        "24": [
          "C"
        ],
        "25": [
          "B"
        ],
        "26": [
          "C"
        ],
        "27": [
          "priorities"
        ],
        "28": [
          "timetable"
        ],
        "29": [
          "tasks",
          "small tasks"
        ],
        "30": [
          "paragraph",
          "single paragraph"
        ],
        "31": [
          "C"
        ],
        "32": [
          "B"
        ],
        "33": [
          "C"
        ],
        "34": [
          "A"
        ],
        "35": [
          "B"
        ],
        "36": [
          "B"
        ],
        "37": [
          "animal",
          "creature"
        ],
        "38": [
          "sea level",
          "water level",
          "sea levels",
          "water levels"
        ],
        "39": [
          "hunting"
        ],
        "40": [
          "creation"
        ]
      },
      "eitherOrder": [
        [
          21,
          22
        ],
        [
          23,
          24
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-09-test-1",
      "book": 9,
      "test": 1,
      "title": "剑桥雅思 9 · Test 1",
      "pdf": "Cambridge-IELTS-09.pdf",
      "pages": [
        {
          "page": 1,
          "file": "p1.jpg",
          "bytes": 97693
        },
        {
          "page": 2,
          "file": "p2.jpg",
          "bytes": 114660
        },
        {
          "page": 3,
          "file": "p3.jpg",
          "bytes": 61130
        },
        {
          "page": 4,
          "file": "p4.jpg",
          "bytes": 111184
        },
        {
          "page": 5,
          "file": "p5.jpg",
          "bytes": 114108
        },
        {
          "page": 6,
          "file": "p6.jpg",
          "bytes": 155447
        }
      ],
      "sections": {
        "1": [
          1
        ],
        "2": [
          2,
          3
        ],
        "3": [
          4
        ],
        "4": [
          6
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-09-test-1",
      "book": 9,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "answering the phone",
          "answer the phone",
          "answering phone",
          "answer phone"
        ],
        "2": [
          "hillsdunne road",
          "hillsdunne rd"
        ],
        "3": [
          "library"
        ],
        "4": [
          "4.45",
          "4:45"
        ],
        "5": [
          "national holidays"
        ],
        "6": [
          "after 11",
          "after 11 o'clock",
          "after 11 oclock",
          "after eleven"
        ],
        "7": [
          "clear voice"
        ],
        "8": [
          "think quickly"
        ],
        "9": [
          "22 october",
          "october 22"
        ],
        "10": [
          "manuja"
        ],
        "11": [
          "branch"
        ],
        "12": [
          "west"
        ],
        "13": [
          "clothing"
        ],
        "14": [
          "10"
        ],
        "15": [
          "running"
        ],
        "16": [
          "bags"
        ],
        "17": [
          "A"
        ],
        "18": [
          "A"
        ],
        "19": [
          "A"
        ],
        "20": [
          "E"
        ],
        "21": [
          "B"
        ],
        "22": [
          "C"
        ],
        "23": [
          "B"
        ],
        "24": [
          "A"
        ],
        "25": [
          "C"
        ],
        "26": [
          "B"
        ],
        "27": [
          "A"
        ],
        "28": [
          "B"
        ],
        "29": [
          "C"
        ],
        "30": [
          "B"
        ],
        "31": [
          "tide",
          "tides"
        ],
        "32": [
          "hearing",
          "ear",
          "ears"
        ],
        "33": [
          "plants and animals",
          "animals and plants",
          "plants animals",
          "animals plants"
        ],
        "34": [
          "feeding"
        ],
        "35": [
          "noise",
          "noises"
        ],
        "36": [
          "healthy"
        ],
        "37": [
          "group"
        ],
        "38": [
          "social"
        ],
        "39": [
          "leader"
        ],
        "40": [
          "network",
          "networks"
        ]
      },
      "eitherOrder": [
        [
          19,
          20
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-09-test-2",
      "book": 9,
      "test": 2,
      "title": "剑桥雅思 9 · Test 2",
      "pdf": "Cambridge-IELTS-09.pdf",
      "pages": [
        {
          "page": 28,
          "file": "p28.jpg",
          "bytes": 121502
        },
        {
          "page": 29,
          "file": "p29.jpg",
          "bytes": 116261
        },
        {
          "page": 30,
          "file": "p30.jpg",
          "bytes": 101396
        },
        {
          "page": 31,
          "file": "p31.jpg",
          "bytes": 105902
        },
        {
          "page": 32,
          "file": "p32.jpg",
          "bytes": 88896
        },
        {
          "page": 33,
          "file": "p33.jpg",
          "bytes": 105780
        },
        {
          "page": 34,
          "file": "p34.jpg",
          "bytes": 67622
        }
      ],
      "sections": {
        "1": [
          28
        ],
        "2": [
          29,
          30
        ],
        "3": [
          31,
          32
        ],
        "4": [
          33
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-09-test-2",
      "book": 9,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "bhatt"
        ],
        "2": [
          "31 march",
          "march 31"
        ],
        "3": [
          "nursing"
        ],
        "4": [
          "2"
        ],
        "5": [
          "meat"
        ],
        "6": [
          "bedsit"
        ],
        "7": [
          "theatre",
          "theater"
        ],
        "8": [
          "mature",
          "older"
        ],
        "9": [
          "town"
        ],
        "10": [
          "shared"
        ],
        "11": [
          "trees"
        ],
        "12": [
          "friday",
          "sunday"
        ],
        "13": [
          "farm"
        ],
        "14": [
          "C"
        ],
        "15": [
          "B"
        ],
        "16": [
          "A"
        ],
        "17": [
          "A"
        ],
        "18": [
          "I"
        ],
        "19": [
          "F"
        ],
        "20": [
          "E"
        ],
        "21": [
          "C"
        ],
        "22": [
          "B"
        ],
        "23": [
          "B"
        ],
        "24": [
          "C"
        ],
        "25": [
          "reading"
        ],
        "26": [
          "cd"
        ],
        "27": [
          "workbooks"
        ],
        "28": [
          "timetable",
          "schedule"
        ],
        "29": [
          "alarm"
        ],
        "30": [
          "email",
          "emails"
        ],
        "31": [
          "central"
        ],
        "32": [
          "conversation",
          "conversations"
        ],
        "33": [
          "effectively"
        ],
        "34": [
          "risk",
          "risks"
        ],
        "35": [
          "levels"
        ],
        "36": [
          "description",
          "descriptions"
        ],
        "37": [
          "technical"
        ],
        "38": [
          "change"
        ],
        "39": [
          "responsibility"
        ],
        "40": [
          "flexible"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-09-test-3",
      "book": 9,
      "test": 3,
      "title": "剑桥雅思 9 · Test 3",
      "pdf": "Cambridge-IELTS-09.pdf",
      "pages": [
        {
          "page": 57,
          "file": "p57.jpg",
          "bytes": 100586
        },
        {
          "page": 58,
          "file": "p58.jpg",
          "bytes": 88182
        },
        {
          "page": 59,
          "file": "p59.jpg",
          "bytes": 104656
        },
        {
          "page": 60,
          "file": "p60.jpg",
          "bytes": 91101
        },
        {
          "page": 61,
          "file": "p61.jpg",
          "bytes": 108247
        },
        {
          "page": 62,
          "file": "p62.jpg",
          "bytes": 110167
        },
        {
          "page": 63,
          "file": "p63.jpg",
          "bytes": 77944
        }
      ],
      "sections": {
        "1": [
          57,
          58
        ],
        "2": [
          59,
          60
        ],
        "3": [
          61
        ],
        "4": [
          62
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-09-test-3",
      "book": 9,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "300"
        ],
        "2": [
          "sunshade"
        ],
        "3": [
          "balcony"
        ],
        "4": [
          "forest",
          "forests"
        ],
        "5": [
          "319"
        ],
        "6": [
          "10,000",
          "10000"
        ],
        "7": [
          "relative"
        ],
        "8": [
          "missed"
        ],
        "9": [
          "item"
        ],
        "10": [
          "ludlow"
        ],
        "11": [
          "C"
        ],
        "12": [
          "A"
        ],
        "13": [
          "C"
        ],
        "14": [
          "E"
        ],
        "15": [
          "H"
        ],
        "16": [
          "F"
        ],
        "17": [
          "C"
        ],
        "18": [
          "G"
        ],
        "19": [
          "120"
        ],
        "20": [
          "5 to 12",
          "5-12",
          "5 12"
        ],
        "21": [
          "fishing industry"
        ],
        "22": [
          "statistics"
        ],
        "23": [
          "note-taking",
          "note taking"
        ],
        "24": [
          "confidence"
        ],
        "25": [
          "ideas"
        ],
        "26": [
          "student support"
        ],
        "27": [
          "places"
        ],
        "28": [
          "general"
        ],
        "29": [
          "3 times",
          "three times"
        ],
        "30": [
          "25"
        ],
        "31": [
          "B"
        ],
        "32": [
          "A"
        ],
        "33": [
          "glass"
        ],
        "34": [
          "insulation"
        ],
        "35": [
          "windows"
        ],
        "36": [
          "electricity"
        ],
        "37": [
          "floor",
          "floors"
        ],
        "38": [
          "waste"
        ],
        "39": [
          "concrete"
        ],
        "40": [
          "15 years"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-09-test-4",
      "book": 9,
      "test": 4,
      "title": "剑桥雅思 9 · Test 4",
      "pdf": "Cambridge-IELTS-09.pdf",
      "pages": [
        {
          "page": 84,
          "file": "p84.jpg",
          "bytes": 99867
        },
        {
          "page": 85,
          "file": "p85.jpg",
          "bytes": 88641
        },
        {
          "page": 86,
          "file": "p86.jpg",
          "bytes": 80912
        },
        {
          "page": 87,
          "file": "p87.jpg",
          "bytes": 76949
        },
        {
          "page": 88,
          "file": "p88.jpg",
          "bytes": 56536
        },
        {
          "page": 89,
          "file": "p89.jpg",
          "bytes": 94976
        },
        {
          "page": 90,
          "file": "p90.jpg",
          "bytes": 79793
        },
        {
          "page": 91,
          "file": "p91.jpg",
          "bytes": 115862
        }
      ],
      "sections": {
        "1": [
          84,
          85
        ],
        "2": [
          86,
          87,
          88
        ],
        "3": [
          89,
          90
        ],
        "4": [
          91
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-09-test-4",
      "book": 9,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "babies"
        ],
        "2": [
          "eshol",
          "eshol"
        ],
        "3": [
          "evening"
        ],
        "4": [
          "gormley"
        ],
        "5": [
          "B"
        ],
        "6": [
          "E"
        ],
        "7": [
          "heart"
        ],
        "8": [
          "primary school"
        ],
        "9": [
          "4.30",
          "4:30"
        ],
        "10": [
          "ages"
        ],
        "11": [
          "B"
        ],
        "12": [
          "C"
        ],
        "13": [
          "E"
        ],
        "14": [
          "B"
        ],
        "15": [
          "E"
        ],
        "16": [
          "D"
        ],
        "17": [
          "A"
        ],
        "18": [
          "C"
        ],
        "19": [
          "732281"
        ],
        "20": [
          "thursday",
          "thursdays"
        ],
        "21": [
          "A"
        ],
        "22": [
          "C"
        ],
        "23": [
          "approach"
        ],
        "24": [
          "mature"
        ],
        "25": [
          "interest"
        ],
        "26": [
          "groups"
        ],
        "27": [
          "every 2 days",
          "every two days"
        ],
        "28": [
          "2 weeks",
          "two weeks"
        ],
        "29": [
          "confident"
        ],
        "30": [
          "education system"
        ],
        "31": [
          "C"
        ],
        "32": [
          "A"
        ],
        "33": [
          "B"
        ],
        "34": [
          "B"
        ],
        "35": [
          "A"
        ],
        "36": [
          "C"
        ],
        "37": [
          "frog",
          "frogs"
        ],
        "38": [
          "predators"
        ],
        "39": [
          "count"
        ],
        "40": [
          "seed",
          "seeds"
        ]
      },
      "eitherOrder": [
        [
          5,
          6
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-10-test-1",
      "book": 10,
      "test": 1,
      "title": "剑桥雅思 10 · Test 1",
      "pdf": "Cambridge-IELTS-10.pdf",
      "pages": [
        {
          "page": 2,
          "file": "p2.jpg",
          "bytes": 326339
        },
        {
          "page": 3,
          "file": "p3.jpg",
          "bytes": 232238
        },
        {
          "page": 4,
          "file": "p4.jpg",
          "bytes": 196309
        },
        {
          "page": 5,
          "file": "p5.jpg",
          "bytes": 334257
        },
        {
          "page": 6,
          "file": "p6.jpg",
          "bytes": 281301
        },
        {
          "page": 7,
          "file": "p7.jpg",
          "bytes": 256183
        },
        {
          "page": 8,
          "file": "p8.jpg",
          "bytes": 327226
        }
      ],
      "sections": {
        "1": [
          2,
          3
        ],
        "2": [
          4,
          5
        ],
        "3": [
          6,
          7
        ],
        "4": [
          8
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-10-test-1",
      "book": 10,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "ardleigh"
        ],
        "2": [
          "newspaper"
        ],
        "3": [
          "theme"
        ],
        "4": [
          "tent"
        ],
        "5": [
          "castle"
        ],
        "6": [
          "beach",
          "beaches"
        ],
        "7": [
          "2020"
        ],
        "8": [
          "flight"
        ],
        "9": [
          "429"
        ],
        "10": [
          "dinner"
        ],
        "11": [
          "A"
        ],
        "12": [
          "C"
        ],
        "13": [
          "health problems"
        ],
        "14": [
          "safety rules"
        ],
        "15": [
          "plan"
        ],
        "16": [
          "joining"
        ],
        "17": [
          "free entry"
        ],
        "18": [
          "peak"
        ],
        "19": [
          "guests"
        ],
        "20": [
          "photo card",
          "photo cards"
        ],
        "21": [
          "C"
        ],
        "22": [
          "A"
        ],
        "23": [
          "B"
        ],
        "24": [
          "A"
        ],
        "25": [
          "C"
        ],
        "26": [
          "presentation"
        ],
        "27": [
          "model"
        ],
        "28": [
          "material",
          "materials"
        ],
        "29": [
          "grant"
        ],
        "30": [
          "technical"
        ],
        "31": [
          "gene"
        ],
        "32": [
          "power",
          "powers"
        ],
        "33": [
          "strangers"
        ],
        "34": [
          "erosion"
        ],
        "35": [
          "islands"
        ],
        "36": [
          "roads"
        ],
        "37": [
          "fishing"
        ],
        "38": [
          "reproduction"
        ],
        "39": [
          "method",
          "methods"
        ],
        "40": [
          "expansion"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-10-test-2",
      "book": 10,
      "test": 2,
      "title": "剑桥雅思 10 · Test 2",
      "pdf": "Cambridge-IELTS-10.pdf",
      "pages": [
        {
          "page": 25,
          "file": "p25.jpg",
          "bytes": 230879
        },
        {
          "page": 26,
          "file": "p26.jpg",
          "bytes": 152358
        },
        {
          "page": 27,
          "file": "p27.jpg",
          "bytes": 290830
        },
        {
          "page": 28,
          "file": "p28.jpg",
          "bytes": 220567
        },
        {
          "page": 29,
          "file": "p29.jpg",
          "bytes": 206158
        },
        {
          "page": 30,
          "file": "p30.jpg",
          "bytes": 414117
        },
        {
          "page": 31,
          "file": "p31.jpg",
          "bytes": 283049
        },
        {
          "page": 32,
          "file": "p32.jpg",
          "bytes": 154641
        }
      ],
      "sections": {
        "1": [
          25,
          26
        ],
        "2": [
          27,
          28
        ],
        "3": [
          29,
          30
        ],
        "4": [
          31,
          32
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-10-test-2",
      "book": 10,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "hardie"
        ],
        "2": [
          "19"
        ],
        "3": [
          "gt8 2lc",
          "gt82lc"
        ],
        "4": [
          "hairdresser"
        ],
        "5": [
          "dentist",
          "dentist's",
          "dentists"
        ],
        "6": [
          "lighting"
        ],
        "7": [
          "trains"
        ],
        "8": [
          "safe"
        ],
        "9": [
          "shower"
        ],
        "10": [
          "training"
        ],
        "11": [
          "A"
        ],
        "12": [
          "C"
        ],
        "13": [
          "C"
        ],
        "14": [
          "A"
        ],
        "15": [
          "E"
        ],
        "16": [
          "F"
        ],
        "17": [
          "D"
        ],
        "18": [
          "H"
        ],
        "19": [
          "A"
        ],
        "20": [
          "B"
        ],
        "21": [
          "B"
        ],
        "22": [
          "C"
        ],
        "23": [
          "B"
        ],
        "24": [
          "E"
        ],
        "25": [
          "A"
        ],
        "26": [
          "C"
        ],
        "27": [
          "C"
        ],
        "28": [
          "A"
        ],
        "29": [
          "B"
        ],
        "30": [
          "A"
        ],
        "31": [
          "competition"
        ],
        "32": [
          "global"
        ],
        "33": [
          "demand"
        ],
        "34": [
          "customers"
        ],
        "35": [
          "regulation"
        ],
        "36": [
          "project"
        ],
        "37": [
          "flexible"
        ],
        "38": [
          "leadership"
        ],
        "39": [
          "women"
        ],
        "40": [
          "self-employed",
          "self employed"
        ]
      },
      "eitherOrder": [
        [
          21,
          22
        ],
        [
          23,
          24
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-10-test-3",
      "book": 10,
      "test": 3,
      "title": "剑桥雅思 10 · Test 3",
      "pdf": "Cambridge-IELTS-10.pdf",
      "pages": [
        {
          "page": 49,
          "file": "p49.jpg",
          "bytes": 320200
        },
        {
          "page": 50,
          "file": "p50.jpg",
          "bytes": 307666
        },
        {
          "page": 51,
          "file": "p51.jpg",
          "bytes": 305229
        },
        {
          "page": 52,
          "file": "p52.jpg",
          "bytes": 330955
        },
        {
          "page": 53,
          "file": "p53.jpg",
          "bytes": 284696
        },
        {
          "page": 54,
          "file": "p54.jpg",
          "bytes": 308649
        },
        {
          "page": 55,
          "file": "p55.jpg",
          "bytes": 245383
        }
      ],
      "sections": {
        "1": [
          49
        ],
        "2": [
          50,
          51
        ],
        "3": [
          52,
          53
        ],
        "4": [
          54,
          55
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-10-test-3",
      "book": 10,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "4"
        ],
        "2": [
          "46 wombat"
        ],
        "3": [
          "thursday"
        ],
        "4": [
          "8.30",
          "8:30"
        ],
        "5": [
          "red"
        ],
        "6": [
          "lunch"
        ],
        "7": [
          "glasses"
        ],
        "8": [
          "ball"
        ],
        "9": [
          "aunt"
        ],
        "10": [
          "month"
        ],
        "11": [
          "C"
        ],
        "12": [
          "E"
        ],
        "13": [
          "B"
        ],
        "14": [
          "A"
        ],
        "15": [
          "C"
        ],
        "16": [
          "B"
        ],
        "17": [
          "C"
        ],
        "18": [
          "D"
        ],
        "19": [
          "D"
        ],
        "20": [
          "A"
        ],
        "21": [
          "C"
        ],
        "22": [
          "A"
        ],
        "23": [
          "A"
        ],
        "24": [
          "B"
        ],
        "25": [
          "B"
        ],
        "26": [
          "E"
        ],
        "27": [
          "D"
        ],
        "28": [
          "A"
        ],
        "29": [
          "G"
        ],
        "30": [
          "C"
        ],
        "31": [
          "achievement",
          "achievements"
        ],
        "32": [
          "personality",
          "character"
        ],
        "33": [
          "situational"
        ],
        "34": [
          "friend"
        ],
        "35": [
          "aspirations",
          "ambitions"
        ],
        "36": [
          "style"
        ],
        "37": [
          "development"
        ],
        "38": [
          "vision"
        ],
        "39": [
          "structures"
        ],
        "40": [
          "innovation",
          "innovations"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-10-test-4",
      "book": 10,
      "test": 4,
      "title": "剑桥雅思 10 · Test 4",
      "pdf": "Cambridge-IELTS-10.pdf",
      "pages": [
        {
          "page": 72,
          "file": "p72.jpg",
          "bytes": 211888
        },
        {
          "page": 73,
          "file": "p73.jpg",
          "bytes": 221831
        },
        {
          "page": 74,
          "file": "p74.jpg",
          "bytes": 290795
        },
        {
          "page": 75,
          "file": "p75.jpg",
          "bytes": 289185
        },
        {
          "page": 76,
          "file": "p76.jpg",
          "bytes": 219279
        },
        {
          "page": 77,
          "file": "p77.jpg",
          "bytes": 328260
        },
        {
          "page": 78,
          "file": "p78.jpg",
          "bytes": 266726
        },
        {
          "page": 79,
          "file": "p79.jpg",
          "bytes": 297658
        }
      ],
      "sections": {
        "1": [
          72,
          73
        ],
        "2": [
          74,
          75
        ],
        "3": [
          76,
          77
        ],
        "4": [
          78,
          79
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-10-test-4",
      "book": 10,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "pargetter"
        ],
        "2": [
          "east"
        ],
        "3": [
          "library"
        ],
        "4": [
          "morning",
          "mornings"
        ],
        "5": [
          "postbox"
        ],
        "6": [
          "prices"
        ],
        "7": [
          "glass"
        ],
        "8": [
          "cooker"
        ],
        "9": [
          "week"
        ],
        "10": [
          "fence"
        ],
        "11": [
          "B"
        ],
        "12": [
          "B"
        ],
        "13": [
          "A"
        ],
        "14": [
          "A"
        ],
        "15": [
          "C"
        ],
        "16": [
          "trains"
        ],
        "17": [
          "dark"
        ],
        "18": [
          "games"
        ],
        "19": [
          "guided tour"
        ],
        "20": [
          "ladder",
          "ladders"
        ],
        "21": [
          "A"
        ],
        "22": [
          "E"
        ],
        "23": [
          "B"
        ],
        "24": [
          "C"
        ],
        "25": [
          "D"
        ],
        "26": [
          "F"
        ],
        "27": [
          "G"
        ],
        "28": [
          "B"
        ],
        "29": [
          "E"
        ],
        "30": [
          "C"
        ],
        "31": [
          "C"
        ],
        "32": [
          "B"
        ],
        "33": [
          "C"
        ],
        "34": [
          "metal",
          "metals"
        ],
        "35": [
          "space"
        ],
        "36": [
          "memory"
        ],
        "37": [
          "solar"
        ],
        "38": [
          "oil"
        ],
        "39": [
          "waste"
        ],
        "40": [
          "tests"
        ]
      },
      "eitherOrder": [
        [
          21,
          22
        ],
        [
          23,
          24
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-11-test-1",
      "book": 11,
      "test": 1,
      "title": "剑桥雅思 11 · Test 1",
      "pdf": "Cambridge-IELTS-11.pdf",
      "pages": [
        {
          "page": 8,
          "file": "p8.jpg",
          "bytes": 109405
        },
        {
          "page": 9,
          "file": "p9.jpg",
          "bytes": 46876
        },
        {
          "page": 10,
          "file": "p10.jpg",
          "bytes": 58846
        },
        {
          "page": 11,
          "file": "p11.jpg",
          "bytes": 91312
        },
        {
          "page": 12,
          "file": "p12.jpg",
          "bytes": 150333
        },
        {
          "page": 13,
          "file": "p13.jpg",
          "bytes": 65722
        },
        {
          "page": 14,
          "file": "p14.jpg",
          "bytes": 97045
        },
        {
          "page": 15,
          "file": "p15.jpg",
          "bytes": 62922
        }
      ],
      "sections": {
        "1": [
          8,
          9
        ],
        "2": [
          10,
          11
        ],
        "3": [
          12,
          13
        ],
        "4": [
          14,
          15
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-11-test-1",
      "book": 11,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "charlton"
        ],
        "2": [
          "£115",
          "115",
          "a hundred and fifteen",
          "one hundred and fifteen"
        ],
        "3": [
          "cash"
        ],
        "4": [
          "parking"
        ],
        "5": [
          "music"
        ],
        "6": [
          "entry"
        ],
        "7": [
          "stage"
        ],
        "8": [
          "code"
        ],
        "9": [
          "floor",
          "floors"
        ],
        "10": [
          "decoration",
          "decorations"
        ],
        "11": [
          "animal",
          "animals"
        ],
        "12": [
          "tool",
          "tools"
        ],
        "13": [
          "shoes"
        ],
        "14": [
          "dog",
          "dogs"
        ],
        "15": [
          "F"
        ],
        "16": [
          "G"
        ],
        "17": [
          "D"
        ],
        "18": [
          "H"
        ],
        "19": [
          "C"
        ],
        "20": [
          "A"
        ],
        "21": [
          "C"
        ],
        "22": [
          "B"
        ],
        "23": [
          "B"
        ],
        "24": [
          "C"
        ],
        "25": [
          "A"
        ],
        "26": [
          "B"
        ],
        "27": [
          "C"
        ],
        "28": [
          "A"
        ],
        "29": [
          "B"
        ],
        "30": [
          "A"
        ],
        "31": [
          "conservation"
        ],
        "32": [
          "food",
          "foods"
        ],
        "33": [
          "surface"
        ],
        "34": [
          "oxygen",
          "o2"
        ],
        "35": [
          "mammals"
        ],
        "36": [
          "ice"
        ],
        "37": [
          "decline",
          "declining",
          "decrease"
        ],
        "38": [
          "map"
        ],
        "39": [
          "migration"
        ],
        "40": [
          "consumption"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-11-test-2",
      "book": 11,
      "test": 2,
      "title": "剑桥雅思 11 · Test 2",
      "pdf": "Cambridge-IELTS-11.pdf",
      "pages": [
        {
          "page": 31,
          "file": "p31.jpg",
          "bytes": 79514
        },
        {
          "page": 32,
          "file": "p32.jpg",
          "bytes": 37106
        },
        {
          "page": 33,
          "file": "p33.jpg",
          "bytes": 87893
        },
        {
          "page": 34,
          "file": "p34.jpg",
          "bytes": 82116
        },
        {
          "page": 35,
          "file": "p35.jpg",
          "bytes": 110367
        },
        {
          "page": 36,
          "file": "p36.jpg",
          "bytes": 69549
        },
        {
          "page": 37,
          "file": "p37.jpg",
          "bytes": 78426
        },
        {
          "page": 38,
          "file": "p38.jpg",
          "bytes": 65460
        }
      ],
      "sections": {
        "1": [
          31,
          32
        ],
        "2": [
          33,
          34
        ],
        "3": [
          35,
          36
        ],
        "4": [
          37,
          38
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-11-test-2",
      "book": 11,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "hostel"
        ],
        "2": [
          "buckleigh"
        ],
        "3": [
          "pe9 7qt",
          "pe97qt"
        ],
        "4": [
          "waiter"
        ],
        "5": [
          "politics"
        ],
        "6": [
          "cycling"
        ],
        "7": [
          "cinema"
        ],
        "8": [
          "disabled"
        ],
        "9": [
          "4.30 pm",
          "4.30",
          "half past four",
          "4:30"
        ],
        "10": [
          "07788 136711",
          "07788136711"
        ],
        "11": [
          "A",
          "B"
        ],
        "12": [
          "B",
          "A"
        ],
        "13": [
          "B",
          "D"
        ],
        "14": [
          "D",
          "B"
        ],
        "15": [
          "C",
          "E"
        ],
        "16": [
          "E",
          "C"
        ],
        "17": [
          "G"
        ],
        "18": [
          "D"
        ],
        "19": [
          "B"
        ],
        "20": [
          "F"
        ],
        "21": [
          "A"
        ],
        "22": [
          "A"
        ],
        "23": [
          "C"
        ],
        "24": [
          "B"
        ],
        "25": [
          "B"
        ],
        "26": [
          "B"
        ],
        "27": [
          "A",
          "D"
        ],
        "28": [
          "D",
          "A"
        ],
        "29": [
          "C",
          "E"
        ],
        "30": [
          "E",
          "C"
        ],
        "31": [
          "social"
        ],
        "32": [
          "factory"
        ],
        "33": [
          "canal"
        ],
        "34": [
          "bridge"
        ],
        "35": [
          "box"
        ],
        "36": [
          "screen"
        ],
        "37": [
          "rubber"
        ],
        "38": [
          "curved"
        ],
        "39": [
          "curtains"
        ],
        "40": [
          "international"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ],
        [
          13,
          14
        ],
        [
          15,
          16
        ],
        [
          27,
          28
        ],
        [
          29,
          30
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-11-test-3",
      "book": 11,
      "test": 3,
      "title": "剑桥雅思 11 · Test 3",
      "pdf": "Cambridge-IELTS-11.pdf",
      "pages": [
        {
          "page": 55,
          "file": "p55.jpg",
          "bytes": 107651
        },
        {
          "page": 56,
          "file": "p56.jpg",
          "bytes": 55306
        },
        {
          "page": 57,
          "file": "p57.jpg",
          "bytes": 100295
        },
        {
          "page": 58,
          "file": "p58.jpg",
          "bytes": 74340
        },
        {
          "page": 59,
          "file": "p59.jpg",
          "bytes": 69198
        },
        {
          "page": 60,
          "file": "p60.jpg",
          "bytes": 59626
        },
        {
          "page": 61,
          "file": "p61.jpg",
          "bytes": 118716
        },
        {
          "page": 62,
          "file": "p62.jpg",
          "bytes": 67674
        }
      ],
      "sections": {
        "1": [
          55,
          56
        ],
        "2": [
          57,
          58
        ],
        "3": [
          59,
          60
        ],
        "4": [
          61,
          62
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-11-test-3",
      "book": 11,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "B"
        ],
        "2": [
          "C"
        ],
        "3": [
          "B"
        ],
        "4": [
          "A"
        ],
        "5": [
          "C"
        ],
        "6": [
          "A"
        ],
        "7": [
          "birds"
        ],
        "8": [
          "flowers"
        ],
        "9": [
          "mushrooms"
        ],
        "10": [
          "river"
        ],
        "11": [
          "C"
        ],
        "12": [
          "B"
        ],
        "13": [
          "B"
        ],
        "14": [
          "A"
        ],
        "15": [
          "C"
        ],
        "16": [
          "G"
        ],
        "17": [
          "A"
        ],
        "18": [
          "C"
        ],
        "19": [
          "B"
        ],
        "20": [
          "F"
        ],
        "21": [
          "cave"
        ],
        "22": [
          "tiger"
        ],
        "23": [
          "dancing"
        ],
        "24": [
          "crying"
        ],
        "25": [
          "grass"
        ],
        "26": [
          "scarf"
        ],
        "27": [
          "A"
        ],
        "28": [
          "C"
        ],
        "29": [
          "D"
        ],
        "30": [
          "B"
        ],
        "31": [
          "attitude",
          "attitudes"
        ],
        "32": [
          "numbers"
        ],
        "33": [
          "time",
          "minutes"
        ],
        "34": [
          "software"
        ],
        "35": [
          "patients"
        ],
        "36": [
          "emotions",
          "feelings"
        ],
        "37": [
          "income"
        ],
        "38": [
          "comfortable"
        ],
        "39": [
          "observation"
        ],
        "40": [
          "analysis"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-11-test-4",
      "book": 11,
      "test": 4,
      "title": "剑桥雅思 11 · Test 4",
      "pdf": "Cambridge-IELTS-11.pdf",
      "pages": [
        {
          "page": 78,
          "file": "p78.jpg",
          "bytes": 80755
        },
        {
          "page": 79,
          "file": "p79.jpg",
          "bytes": 45460
        },
        {
          "page": 80,
          "file": "p80.jpg",
          "bytes": 89397
        },
        {
          "page": 81,
          "file": "p81.jpg",
          "bytes": 67046
        },
        {
          "page": 82,
          "file": "p82.jpg",
          "bytes": 112088
        },
        {
          "page": 83,
          "file": "p83.jpg",
          "bytes": 104590
        },
        {
          "page": 84,
          "file": "p84.jpg",
          "bytes": 144289
        }
      ],
      "sections": {
        "1": [
          78,
          79
        ],
        "2": [
          80,
          81
        ],
        "3": [
          82,
          83
        ],
        "4": [
          84
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-11-test-4",
      "book": 11,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "secondary"
        ],
        "2": [
          "flute"
        ],
        "3": [
          "cinema"
        ],
        "4": [
          "concert"
        ],
        "5": [
          "market"
        ],
        "6": [
          "bythwaite"
        ],
        "7": [
          "actor"
        ],
        "8": [
          "A"
        ],
        "9": [
          "B"
        ],
        "10": [
          "C"
        ],
        "11": [
          "E"
        ],
        "12": [
          "D"
        ],
        "13": [
          "G"
        ],
        "14": [
          "B"
        ],
        "15": [
          "C"
        ],
        "16": [
          "A"
        ],
        "17": [
          "F"
        ],
        "18": [
          "H"
        ],
        "19": [
          "C"
        ],
        "20": [
          "B"
        ],
        "21": [
          "B",
          "D"
        ],
        "22": [
          "D",
          "B"
        ],
        "23": [
          "A",
          "B"
        ],
        "24": [
          "B",
          "A"
        ],
        "25": [
          "B",
          "E"
        ],
        "26": [
          "E",
          "B"
        ],
        "27": [
          "C"
        ],
        "28": [
          "A"
        ],
        "29": [
          "A"
        ],
        "30": [
          "C"
        ],
        "31": [
          "dry"
        ],
        "32": [
          "hard"
        ],
        "33": [
          "sugar",
          "sugars"
        ],
        "34": [
          "roots"
        ],
        "35": [
          "moist",
          "damp",
          "wet"
        ],
        "36": [
          "variety"
        ],
        "37": [
          "cattle"
        ],
        "38": [
          "gardens",
          "gardening"
        ],
        "39": [
          "grasses"
        ],
        "40": [
          "payment",
          "payments",
          "money"
        ]
      },
      "eitherOrder": [
        [
          21,
          22
        ],
        [
          23,
          24
        ],
        [
          25,
          26
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-12-test-5",
      "book": 12,
      "test": 5,
      "title": "剑桥雅思 12 · Test 5",
      "pdf": "Cambridge-IELTS-12.pdf",
      "pages": [
        {
          "page": 10,
          "file": "p10.jpg",
          "bytes": 72219
        },
        {
          "page": 11,
          "file": "p11.jpg",
          "bytes": 26572
        },
        {
          "page": 12,
          "file": "p12.jpg",
          "bytes": 72591
        },
        {
          "page": 13,
          "file": "p13.jpg",
          "bytes": 36959
        },
        {
          "page": 14,
          "file": "p14.jpg",
          "bytes": 89503
        },
        {
          "page": 15,
          "file": "p15.jpg",
          "bytes": 89374
        }
      ],
      "sections": {
        "1": [
          10,
          11
        ],
        "2": [
          12,
          13
        ],
        "3": [
          14
        ],
        "4": [
          15
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-12-test-5",
      "book": 12,
      "test": 5,
      "scored": true,
      "answers": {
        "1": [
          "mountains"
        ],
        "2": [
          "horse"
        ],
        "3": [
          "garden",
          "gardens"
        ],
        "4": [
          "lunch"
        ],
        "5": [
          "map"
        ],
        "6": [
          "experience"
        ],
        "7": [
          "ratcheson",
          "ratcheson's",
          "ratcheson s",
          "ratcheons"
        ],
        "8": [
          "helmet"
        ],
        "9": [
          "shops"
        ],
        "10": [
          "267"
        ],
        "11": [
          "A"
        ],
        "12": [
          "A"
        ],
        "13": [
          "C"
        ],
        "14": [
          "C"
        ],
        "15": [
          "A",
          "E"
        ],
        "16": [
          "E",
          "A"
        ],
        "17": [
          "F"
        ],
        "18": [
          "C"
        ],
        "19": [
          "D"
        ],
        "20": [
          "B"
        ],
        "21": [
          "B"
        ],
        "22": [
          "C"
        ],
        "23": [
          "C"
        ],
        "24": [
          "budget"
        ],
        "25": [
          "employment"
        ],
        "26": [
          "safety"
        ],
        "27": [
          "insurance"
        ],
        "28": [
          "diary"
        ],
        "29": [
          "database"
        ],
        "30": [
          "museum"
        ],
        "31": [
          "damage"
        ],
        "32": [
          "side effects"
        ],
        "33": [
          "bridge"
        ],
        "34": [
          "confusion"
        ],
        "35": [
          "smartphone"
        ],
        "36": [
          "resources"
        ],
        "37": [
          "unnecessary",
          "not necessary"
        ],
        "38": [
          "chocolate bar"
        ],
        "39": [
          "problem"
        ],
        "40": [
          "market share"
        ]
      },
      "eitherOrder": [
        [
          15,
          16
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-12-test-6",
      "book": 12,
      "test": 6,
      "title": "剑桥雅思 12 · Test 6",
      "pdf": "Cambridge-IELTS-12.pdf",
      "pages": [
        {
          "page": 30,
          "file": "p30.jpg",
          "bytes": 91314
        },
        {
          "page": 31,
          "file": "p31.jpg",
          "bytes": 55399
        },
        {
          "page": 32,
          "file": "p32.jpg",
          "bytes": 51673
        },
        {
          "page": 33,
          "file": "p33.jpg",
          "bytes": 67490
        },
        {
          "page": 34,
          "file": "p34.jpg",
          "bytes": 64252
        },
        {
          "page": 35,
          "file": "p35.jpg",
          "bytes": 76825
        }
      ],
      "sections": {
        "1": [
          30
        ],
        "2": [
          31,
          32
        ],
        "3": [
          33,
          34
        ],
        "4": [
          35
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-12-test-6",
      "book": 12,
      "test": 6,
      "scored": true,
      "answers": {
        "1": [
          "2.45",
          "2:45"
        ],
        "2": [
          "band"
        ],
        "3": [
          "play"
        ],
        "4": [
          "scientist"
        ],
        "5": [
          "river"
        ],
        "6": [
          "grandparents"
        ],
        "7": [
          "handsworth"
        ],
        "8": [
          "traditional"
        ],
        "9": [
          "outdoor"
        ],
        "10": [
          "logo"
        ],
        "11": [
          "B"
        ],
        "12": [
          "C"
        ],
        "13": [
          "A"
        ],
        "14": [
          "B"
        ],
        "15": [
          "C"
        ],
        "16": [
          "F"
        ],
        "17": [
          "B"
        ],
        "18": [
          "E"
        ],
        "19": [
          "G"
        ],
        "20": [
          "C"
        ],
        "21": [
          "C"
        ],
        "22": [
          "B"
        ],
        "23": [
          "C"
        ],
        "24": [
          "A"
        ],
        "25": [
          "C"
        ],
        "26": [
          "E"
        ],
        "27": [
          "G"
        ],
        "28": [
          "D"
        ],
        "29": [
          "C"
        ],
        "30": [
          "A"
        ],
        "31": [
          "bullying"
        ],
        "32": [
          "superiority"
        ],
        "33": [
          "personality"
        ],
        "34": [
          "structural"
        ],
        "35": [
          "absence"
        ],
        "36": [
          "confidence"
        ],
        "37": [
          "visions"
        ],
        "38": [
          "democratic"
        ],
        "39": [
          "respect"
        ],
        "40": [
          "mediator"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-12-test-7",
      "book": 12,
      "test": 7,
      "title": "剑桥雅思 12 · Test 7",
      "pdf": "Cambridge-IELTS-12.pdf",
      "pages": [
        {
          "page": 53,
          "file": "p53.jpg",
          "bytes": 91140
        },
        {
          "page": 54,
          "file": "p54.jpg",
          "bytes": 83144
        },
        {
          "page": 55,
          "file": "p55.jpg",
          "bytes": 46393
        },
        {
          "page": 56,
          "file": "p56.jpg",
          "bytes": 81158
        },
        {
          "page": 57,
          "file": "p57.jpg",
          "bytes": 60691
        },
        {
          "page": 58,
          "file": "p58.jpg",
          "bytes": 83785
        }
      ],
      "sections": {
        "1": [
          53
        ],
        "2": [
          54,
          55
        ],
        "3": [
          56,
          57
        ],
        "4": [
          58
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-12-test-7",
      "book": 12,
      "test": 7,
      "scored": true,
      "answers": {
        "1": [
          "travel",
          "travelling",
          "traveling"
        ],
        "2": [
          "history"
        ],
        "3": [
          "study"
        ],
        "4": [
          "teenagers"
        ],
        "5": [
          "kitchen"
        ],
        "6": [
          "crime"
        ],
        "7": [
          "appointment",
          "booking"
        ],
        "8": [
          "sugar"
        ],
        "9": [
          "stamps"
        ],
        "10": [
          "parking"
        ],
        "11": [
          "D",
          "E"
        ],
        "12": [
          "E",
          "D"
        ],
        "13": [
          "A",
          "C"
        ],
        "14": [
          "C",
          "A"
        ],
        "15": [
          "C"
        ],
        "16": [
          "B"
        ],
        "17": [
          "A"
        ],
        "18": [
          "stress"
        ],
        "19": [
          "weight"
        ],
        "20": [
          "families"
        ],
        "21": [
          "C"
        ],
        "22": [
          "E"
        ],
        "23": [
          "H"
        ],
        "24": [
          "B"
        ],
        "25": [
          "A"
        ],
        "26": [
          "F"
        ],
        "27": [
          "A"
        ],
        "28": [
          "C"
        ],
        "29": [
          "B"
        ],
        "30": [
          "B"
        ],
        "31": [
          "insects"
        ],
        "32": [
          "behaviour",
          "behavior"
        ],
        "33": [
          "father"
        ],
        "34": [
          "complex",
          "complicated"
        ],
        "35": [
          "reproduction",
          "breeding"
        ],
        "36": [
          "control"
        ],
        "37": [
          "duck",
          "ducks"
        ],
        "38": [
          "language"
        ],
        "39": [
          "food"
        ],
        "40": [
          "cost",
          "costs",
          "price",
          "prices",
          "bill",
          "bills"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ],
        [
          13,
          14
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-12-test-8",
      "book": 12,
      "test": 8,
      "title": "剑桥雅思 12 · Test 8",
      "pdf": "Cambridge-IELTS-12.pdf",
      "pages": [
        {
          "page": 74,
          "file": "p74.jpg",
          "bytes": 78585
        },
        {
          "page": 75,
          "file": "p75.jpg",
          "bytes": 64144
        },
        {
          "page": 76,
          "file": "p76.jpg",
          "bytes": 47375
        },
        {
          "page": 77,
          "file": "p77.jpg",
          "bytes": 60407
        },
        {
          "page": 78,
          "file": "p78.jpg",
          "bytes": 54477
        },
        {
          "page": 79,
          "file": "p79.jpg",
          "bytes": 112808
        }
      ],
      "sections": {
        "1": [
          74
        ],
        "2": [
          75,
          76
        ],
        "3": [
          77,
          78
        ],
        "4": [
          79
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-12-test-8",
      "book": 12,
      "test": 8,
      "scored": true,
      "answers": {
        "1": [
          "temporary"
        ],
        "2": [
          "doctor"
        ],
        "3": [
          "africa"
        ],
        "4": [
          "youth"
        ],
        "5": [
          "may"
        ],
        "6": [
          "cheese"
        ],
        "7": [
          "arbuthnot",
          "arbhutnot"
        ],
        "8": [
          "dg7 4ph",
          "dg74ph"
        ],
        "9": [
          "tuesday"
        ],
        "10": [
          "talk",
          "presentation"
        ],
        "11": [
          "A"
        ],
        "12": [
          "C"
        ],
        "13": [
          "B"
        ],
        "14": [
          "B"
        ],
        "15": [
          "H"
        ],
        "16": [
          "C"
        ],
        "17": [
          "F"
        ],
        "18": [
          "G"
        ],
        "19": [
          "I"
        ],
        "20": [
          "B"
        ],
        "21": [
          "classification"
        ],
        "22": [
          "worst"
        ],
        "23": [
          "slides"
        ],
        "24": [
          "issues"
        ],
        "25": [
          "F"
        ],
        "26": [
          "A"
        ],
        "27": [
          "E"
        ],
        "28": [
          "C"
        ],
        "29": [
          "G"
        ],
        "30": [
          "B"
        ],
        "31": [
          "garden",
          "gardens"
        ],
        "32": [
          "political"
        ],
        "33": [
          "work",
          "study"
        ],
        "34": [
          "fountain"
        ],
        "35": [
          "social"
        ],
        "36": [
          "lively"
        ],
        "37": [
          "training"
        ],
        "38": [
          "culture"
        ],
        "39": [
          "nature"
        ],
        "40": [
          "silent"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-13-test-1",
      "book": 13,
      "test": 1,
      "title": "剑桥雅思 13 · Test 1",
      "pdf": "Cambridge-IELTS-13.pdf",
      "pages": [
        {
          "page": 11,
          "file": "p11.jpg",
          "bytes": 86986
        },
        {
          "page": 12,
          "file": "p12.jpg",
          "bytes": 70342
        },
        {
          "page": 13,
          "file": "p13.jpg",
          "bytes": 81765
        },
        {
          "page": 14,
          "file": "p14.jpg",
          "bytes": 106346
        },
        {
          "page": 15,
          "file": "p15.jpg",
          "bytes": 84337
        },
        {
          "page": 16,
          "file": "p16.jpg",
          "bytes": 137915
        }
      ],
      "sections": {
        "1": [
          11
        ],
        "2": [
          12,
          13
        ],
        "3": [
          14,
          15
        ],
        "4": [
          16
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-13-test-1",
      "book": 13,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "choose"
        ],
        "2": [
          "private"
        ],
        "3": [
          "20",
          "twenty percent",
          "20 percent",
          "20%"
        ],
        "4": [
          "healthy"
        ],
        "5": [
          "bones"
        ],
        "6": [
          "lecture"
        ],
        "7": [
          "arretsa"
        ],
        "8": [
          "vegetarian"
        ],
        "9": [
          "market"
        ],
        "10": [
          "knife"
        ],
        "11": [
          "B"
        ],
        "12": [
          "C"
        ],
        "13": [
          "B"
        ],
        "14": [
          "E"
        ],
        "15": [
          "D"
        ],
        "16": [
          "B"
        ],
        "17": [
          "G"
        ],
        "18": [
          "C"
        ],
        "19": [
          "H"
        ],
        "20": [
          "I"
        ],
        "21": [
          "A"
        ],
        "22": [
          "C"
        ],
        "23": [
          "B"
        ],
        "24": [
          "C"
        ],
        "25": [
          "B"
        ],
        "26": [
          "G"
        ],
        "27": [
          "C"
        ],
        "28": [
          "H"
        ],
        "29": [
          "A"
        ],
        "30": [
          "E"
        ],
        "31": [
          "crow"
        ],
        "32": [
          "cliffs"
        ],
        "33": [
          "speed"
        ],
        "34": [
          "brain",
          "brains"
        ],
        "35": [
          "food"
        ],
        "36": [
          "behaviour",
          "behaviours",
          "behavior",
          "behaviors"
        ],
        "37": [
          "new"
        ],
        "38": [
          "stress"
        ],
        "39": [
          "tail",
          "tails"
        ],
        "40": [
          "permanent"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-13-test-2",
      "book": 13,
      "test": 2,
      "title": "剑桥雅思 13 · Test 2",
      "pdf": "Cambridge-IELTS-13.pdf",
      "pages": [
        {
          "page": 33,
          "file": "p33.jpg",
          "bytes": 108075
        },
        {
          "page": 34,
          "file": "p34.jpg",
          "bytes": 92782
        },
        {
          "page": 35,
          "file": "p35.jpg",
          "bytes": 59782
        },
        {
          "page": 36,
          "file": "p36.jpg",
          "bytes": 113261
        },
        {
          "page": 37,
          "file": "p37.jpg",
          "bytes": 58740
        },
        {
          "page": 38,
          "file": "p38.jpg",
          "bytes": 137112
        }
      ],
      "sections": {
        "1": [
          33
        ],
        "2": [
          34,
          35
        ],
        "3": [
          36,
          37
        ],
        "4": [
          38
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-13-test-2",
      "book": 13,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "races"
        ],
        "2": [
          "insurance"
        ],
        "3": [
          "jerriz"
        ],
        "4": [
          "25",
          "twenty-five"
        ],
        "5": [
          "stadium"
        ],
        "6": [
          "park"
        ],
        "7": [
          "coffee"
        ],
        "8": [
          "leader"
        ],
        "9": [
          "route"
        ],
        "10": [
          "lights"
        ],
        "11": [
          "C"
        ],
        "12": [
          "B"
        ],
        "13": [
          "C"
        ],
        "14": [
          "B"
        ],
        "15": [
          "B"
        ],
        "16": [
          "A"
        ],
        "17": [
          "C",
          "E"
        ],
        "18": [
          "E",
          "C"
        ],
        "19": [
          "B",
          "D"
        ],
        "20": [
          "D",
          "B"
        ],
        "21": [
          "B"
        ],
        "22": [
          "A"
        ],
        "23": [
          "C"
        ],
        "24": [
          "C"
        ],
        "25": [
          "A"
        ],
        "26": [
          "A"
        ],
        "27": [
          "C"
        ],
        "28": [
          "D"
        ],
        "29": [
          "G"
        ],
        "30": [
          "B"
        ],
        "31": [
          "location"
        ],
        "32": [
          "world"
        ],
        "33": [
          "personal"
        ],
        "34": [
          "attention"
        ],
        "35": [
          "name"
        ],
        "36": [
          "network"
        ],
        "37": [
          "frequency"
        ],
        "38": [
          "colour",
          "color"
        ],
        "39": [
          "brain"
        ],
        "40": [
          "self"
        ]
      },
      "eitherOrder": [
        [
          17,
          18
        ],
        [
          19,
          20
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-13-test-3",
      "book": 13,
      "test": 3,
      "title": "剑桥雅思 13 · Test 3",
      "pdf": "Cambridge-IELTS-13.pdf",
      "pages": [
        {
          "page": 55,
          "file": "p55.jpg",
          "bytes": 76738
        },
        {
          "page": 56,
          "file": "p56.jpg",
          "bytes": 55647
        },
        {
          "page": 57,
          "file": "p57.jpg",
          "bytes": 51493
        },
        {
          "page": 58,
          "file": "p58.jpg",
          "bytes": 90307
        },
        {
          "page": 59,
          "file": "p59.jpg",
          "bytes": 61209
        },
        {
          "page": 60,
          "file": "p60.jpg",
          "bytes": 115092
        }
      ],
      "sections": {
        "1": [
          55
        ],
        "2": [
          56,
          57
        ],
        "3": [
          58,
          59
        ],
        "4": [
          60
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-13-test-3",
      "book": 13,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "850"
        ],
        "2": [
          "bike",
          "bicycle"
        ],
        "3": [
          "parking"
        ],
        "4": [
          "30",
          "thirty"
        ],
        "5": [
          "weekend",
          "weekends"
        ],
        "6": [
          "cinema"
        ],
        "7": [
          "hospital"
        ],
        "8": [
          "dentist"
        ],
        "9": [
          "thursday"
        ],
        "10": [
          "cafe",
          "café"
        ],
        "11": [
          "F"
        ],
        "12": [
          "D"
        ],
        "13": [
          "A"
        ],
        "14": [
          "B"
        ],
        "15": [
          "C"
        ],
        "16": [
          "G"
        ],
        "17": [
          "B",
          "C"
        ],
        "18": [
          "C",
          "B"
        ],
        "19": [
          "B",
          "D"
        ],
        "20": [
          "D",
          "B"
        ],
        "21": [
          "C"
        ],
        "22": [
          "A"
        ],
        "23": [
          "A"
        ],
        "24": [
          "B"
        ],
        "25": [
          "C"
        ],
        "26": [
          "F"
        ],
        "27": [
          "H"
        ],
        "28": [
          "D"
        ],
        "29": [
          "A"
        ],
        "30": [
          "E"
        ],
        "31": [
          "tongue",
          "tongues"
        ],
        "32": [
          "plants"
        ],
        "33": [
          "snakes"
        ],
        "34": [
          "sky"
        ],
        "35": [
          "partner",
          "partners"
        ],
        "36": [
          "contact"
        ],
        "37": [
          "protection"
        ],
        "38": [
          "tail",
          "tails"
        ],
        "39": [
          "steps"
        ],
        "40": [
          "injury",
          "injuries"
        ]
      },
      "eitherOrder": [
        [
          17,
          18
        ],
        [
          19,
          20
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-13-test-4",
      "book": 13,
      "test": 4,
      "title": "剑桥雅思 13 · Test 4",
      "pdf": "Cambridge-IELTS-13.pdf",
      "pages": [
        {
          "page": 77,
          "file": "p77.jpg",
          "bytes": 100358
        },
        {
          "page": 78,
          "file": "p78.jpg",
          "bytes": 104129
        },
        {
          "page": 79,
          "file": "p79.jpg",
          "bytes": 57137
        },
        {
          "page": 80,
          "file": "p80.jpg",
          "bytes": 121625
        },
        {
          "page": 81,
          "file": "p81.jpg",
          "bytes": 69137
        },
        {
          "page": 82,
          "file": "p82.jpg",
          "bytes": 118614
        }
      ],
      "sections": {
        "1": [
          77
        ],
        "2": [
          78,
          79
        ],
        "3": [
          80,
          81
        ],
        "4": [
          82
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-13-test-4",
      "book": 13,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "finance"
        ],
        "2": [
          "maths",
          "math",
          "mathematics"
        ],
        "3": [
          "business"
        ],
        "4": [
          "17",
          "seventeen"
        ],
        "5": [
          "holiday",
          "holidays",
          "vacation",
          "vacations"
        ],
        "6": [
          "college"
        ],
        "7": [
          "location"
        ],
        "8": [
          "jeans"
        ],
        "9": [
          "late"
        ],
        "10": [
          "smile"
        ],
        "11": [
          "A"
        ],
        "12": [
          "B"
        ],
        "13": [
          "A"
        ],
        "14": [
          "C"
        ],
        "15": [
          "A"
        ],
        "16": [
          "B"
        ],
        "17": [
          "B"
        ],
        "18": [
          "D"
        ],
        "19": [
          "A"
        ],
        "20": [
          "E"
        ],
        "21": [
          "A"
        ],
        "22": [
          "A"
        ],
        "23": [
          "C"
        ],
        "24": [
          "C"
        ],
        "25": [
          "B"
        ],
        "26": [
          "A"
        ],
        "27": [
          "B",
          "C"
        ],
        "28": [
          "C",
          "B"
        ],
        "29": [
          "D",
          "E"
        ],
        "30": [
          "E",
          "D"
        ],
        "31": [
          "destruction"
        ],
        "32": [
          "universities",
          "university"
        ],
        "33": [
          "political"
        ],
        "34": [
          "port",
          "ports"
        ],
        "35": [
          "slaves",
          "slavery"
        ],
        "36": [
          "taxation"
        ],
        "37": [
          "sugar"
        ],
        "38": [
          "tea"
        ],
        "39": [
          "transportation"
        ],
        "40": [
          "night"
        ]
      },
      "eitherOrder": [
        [
          27,
          28
        ],
        [
          29,
          30
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-14-test-1",
      "book": 14,
      "test": 1,
      "title": "剑桥雅思 14 · Test 1",
      "pdf": "Cambridge-IELTS-14.pdf",
      "pages": [
        {
          "page": 10,
          "file": "p10.jpg",
          "bytes": 145696
        },
        {
          "page": 11,
          "file": "p11.jpg",
          "bytes": 72741
        },
        {
          "page": 12,
          "file": "p12.jpg",
          "bytes": 64758
        },
        {
          "page": 13,
          "file": "p13.jpg",
          "bytes": 114104
        },
        {
          "page": 14,
          "file": "p14.jpg",
          "bytes": 76006
        },
        {
          "page": 15,
          "file": "p15.jpg",
          "bytes": 137947
        }
      ],
      "sections": {
        "1": [
          10
        ],
        "2": [
          11,
          12
        ],
        "3": [
          13,
          14
        ],
        "4": [
          15
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-14-test-1",
      "book": 14,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "canadian"
        ],
        "2": [
          "furniture"
        ],
        "3": [
          "park"
        ],
        "4": [
          "250",
          "250 sterling",
          "£250",
          "two hundred and fifty"
        ],
        "5": [
          "phone"
        ],
        "6": [
          "10 september",
          "10th september",
          "10(th) september",
          "10 september 2026"
        ],
        "7": [
          "museum"
        ],
        "8": [
          "time"
        ],
        "9": [
          "blond",
          "blonde"
        ],
        "10": [
          "87954 82361",
          "8795482361",
          "87 954 82361"
        ],
        "11": [
          "A"
        ],
        "12": [
          "C"
        ],
        "13": [
          "B"
        ],
        "14": [
          "E"
        ],
        "15": [
          "B"
        ],
        "16": [
          "B"
        ],
        "17": [
          "C"
        ],
        "18": [
          "A"
        ],
        "19": [
          "A"
        ],
        "20": [
          "C"
        ],
        "21": [
          "B"
        ],
        "22": [
          "A"
        ],
        "23": [
          "C"
        ],
        "24": [
          "B"
        ],
        "25": [
          "A"
        ],
        "26": [
          "B"
        ],
        "27": [
          "A"
        ],
        "28": [
          "F"
        ],
        "29": [
          "G"
        ],
        "30": [
          "C"
        ],
        "31": [
          "industry"
        ],
        "32": [
          "constant"
        ],
        "33": [
          "direction"
        ],
        "34": [
          "floor"
        ],
        "35": [
          "predictable"
        ],
        "36": [
          "bay"
        ],
        "37": [
          "gates"
        ],
        "38": [
          "fuel"
        ],
        "39": [
          "jobs"
        ],
        "40": [
          "migration"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ],
        [
          13,
          14
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-14-test-2",
      "book": 14,
      "test": 2,
      "title": "剑桥雅思 14 · Test 2",
      "pdf": "Cambridge-IELTS-14.pdf",
      "pages": [
        {
          "page": 32,
          "file": "p32.jpg",
          "bytes": 136818
        },
        {
          "page": 33,
          "file": "p33.jpg",
          "bytes": 94585
        },
        {
          "page": 34,
          "file": "p34.jpg",
          "bytes": 114510
        },
        {
          "page": 35,
          "file": "p35.jpg",
          "bytes": 100801
        },
        {
          "page": 36,
          "file": "p36.jpg",
          "bytes": 92381
        },
        {
          "page": 37,
          "file": "p37.jpg",
          "bytes": 147948
        }
      ],
      "sections": {
        "1": [
          32
        ],
        "2": [
          33,
          34
        ],
        "3": [
          35,
          36
        ],
        "4": [
          37
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-14-test-2",
      "book": 14,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "219 442 9785",
          "2194429785"
        ],
        "2": [
          "10 october",
          "10th october",
          "10(th) october"
        ],
        "3": [
          "manager"
        ],
        "4": [
          "cawley"
        ],
        "5": [
          "knee"
        ],
        "6": [
          "3 weeks",
          "three weeks"
        ],
        "7": [
          "tennis"
        ],
        "8": [
          "running"
        ],
        "9": [
          "shoulder"
        ],
        "10": [
          "vitamins"
        ],
        "11": [
          "B"
        ],
        "12": [
          "C"
        ],
        "13": [
          "C"
        ],
        "14": [
          "B"
        ],
        "15": [
          "A"
        ],
        "16": [
          "H"
        ],
        "17": [
          "D"
        ],
        "18": [
          "F"
        ],
        "19": [
          "A"
        ],
        "20": [
          "E"
        ],
        "21": [
          "B"
        ],
        "22": [
          "C"
        ],
        "23": [
          "A"
        ],
        "24": [
          "A"
        ],
        "25": [
          "E"
        ],
        "26": [
          "D"
        ],
        "27": [
          "A"
        ],
        "28": [
          "H"
        ],
        "29": [
          "G"
        ],
        "30": [
          "C"
        ],
        "31": [
          "dances"
        ],
        "32": [
          "survival"
        ],
        "33": [
          "clouds"
        ],
        "34": [
          "festivals"
        ],
        "35": [
          "comets"
        ],
        "36": [
          "sky"
        ],
        "37": [
          "instruments"
        ],
        "38": [
          "thermometer"
        ],
        "39": [
          "storms"
        ],
        "40": [
          "telegraph"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-14-test-3",
      "book": 14,
      "test": 3,
      "title": "剑桥雅思 14 · Test 3",
      "pdf": "Cambridge-IELTS-14.pdf",
      "pages": [
        {
          "page": 53,
          "file": "p53.jpg",
          "bytes": 43295
        },
        {
          "page": 54,
          "file": "p54.jpg",
          "bytes": 74487
        },
        {
          "page": 55,
          "file": "p55.jpg",
          "bytes": 68627
        },
        {
          "page": 56,
          "file": "p56.jpg",
          "bytes": 71807
        },
        {
          "page": 57,
          "file": "p57.jpg",
          "bytes": 67325
        },
        {
          "page": 58,
          "file": "p58.jpg",
          "bytes": 156806
        }
      ],
      "sections": {
        "1": [
          53
        ],
        "2": [
          54,
          55
        ],
        "3": [
          56,
          57
        ],
        "4": [
          58
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-14-test-3",
      "book": 14,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "tesla"
        ],
        "2": [
          "microphone"
        ],
        "3": [
          "exhibition"
        ],
        "4": [
          "wifi",
          "wi-fi"
        ],
        "5": [
          "45",
          "forty five"
        ],
        "6": [
          "135"
        ],
        "7": [
          "pool"
        ],
        "8": [
          "airport"
        ],
        "9": [
          "sea"
        ],
        "10": [
          "clubs"
        ],
        "11": [
          "A"
        ],
        "12": [
          "E"
        ],
        "13": [
          "B"
        ],
        "14": [
          "E"
        ],
        "15": [
          "F"
        ],
        "16": [
          "A"
        ],
        "17": [
          "E"
        ],
        "18": [
          "G"
        ],
        "19": [
          "D"
        ],
        "20": [
          "C"
        ],
        "21": [
          "50"
        ],
        "22": [
          "regional"
        ],
        "23": [
          "carnival"
        ],
        "24": [
          "drummer"
        ],
        "25": [
          "film"
        ],
        "26": [
          "parade"
        ],
        "27": [
          "D"
        ],
        "28": [
          "B"
        ],
        "29": [
          "E"
        ],
        "30": [
          "F"
        ],
        "31": [
          "violin"
        ],
        "32": [
          "energy"
        ],
        "33": [
          "complex"
        ],
        "34": [
          "opera"
        ],
        "35": [
          "disturbing"
        ],
        "36": [
          "clarinet"
        ],
        "37": [
          "diversity"
        ],
        "38": [
          "physics"
        ],
        "39": [
          "dance"
        ],
        "40": [
          "olympics"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ],
        [
          13,
          14
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-14-test-4",
      "book": 14,
      "test": 4,
      "title": "剑桥雅思 14 · Test 4",
      "pdf": "Cambridge-IELTS-14.pdf",
      "pages": [
        {
          "page": 75,
          "file": "p75.jpg",
          "bytes": 112196
        },
        {
          "page": 76,
          "file": "p76.jpg",
          "bytes": 59414
        },
        {
          "page": 77,
          "file": "p77.jpg",
          "bytes": 70155
        },
        {
          "page": 78,
          "file": "p78.jpg",
          "bytes": 78934
        },
        {
          "page": 79,
          "file": "p79.jpg",
          "bytes": 121206
        },
        {
          "page": 80,
          "file": "p80.jpg",
          "bytes": 83590
        },
        {
          "page": 81,
          "file": "p81.jpg",
          "bytes": 144627
        }
      ],
      "sections": {
        "1": [
          75,
          76
        ],
        "2": [
          77,
          78
        ],
        "3": [
          79,
          80
        ],
        "4": [
          81
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-14-test-4",
      "book": 14,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "85"
        ],
        "2": [
          "roses"
        ],
        "3": [
          "trees"
        ],
        "4": [
          "stage"
        ],
        "5": [
          "speech"
        ],
        "6": [
          "support"
        ],
        "7": [
          "cabins"
        ],
        "8": [
          "C"
        ],
        "9": [
          "A"
        ],
        "10": [
          "B"
        ],
        "11": [
          "G"
        ],
        "12": [
          "D"
        ],
        "13": [
          "A"
        ],
        "14": [
          "E"
        ],
        "15": [
          "F"
        ],
        "16": [
          "B"
        ],
        "17": [
          "B"
        ],
        "18": [
          "D"
        ],
        "19": [
          "A"
        ],
        "20": [
          "D"
        ],
        "21": [
          "A"
        ],
        "22": [
          "C"
        ],
        "23": [
          "A"
        ],
        "24": [
          "B"
        ],
        "25": [
          "B"
        ],
        "26": [
          "F"
        ],
        "27": [
          "E"
        ],
        "28": [
          "C"
        ],
        "29": [
          "B"
        ],
        "30": [
          "G"
        ],
        "31": [
          "spring"
        ],
        "32": [
          "tools"
        ],
        "33": [
          "maps"
        ],
        "34": [
          "heavy"
        ],
        "35": [
          "marble"
        ],
        "36": [
          "light"
        ],
        "37": [
          "camera",
          "cameras",
          "camera(s)"
        ],
        "38": [
          "medical"
        ],
        "39": [
          "eyes"
        ],
        "40": [
          "wine"
        ]
      },
      "eitherOrder": [
        [
          17,
          18
        ],
        [
          19,
          20
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-15-test-1",
      "book": 15,
      "test": 1,
      "title": "剑桥雅思 15 · Test 1",
      "pdf": "Cambridge-IELTS-15.pdf",
      "pages": [
        {
          "page": 12,
          "file": "p12.jpg",
          "bytes": 111577
        },
        {
          "page": 13,
          "file": "p13.jpg",
          "bytes": 80157
        },
        {
          "page": 14,
          "file": "p14.jpg",
          "bytes": 112121
        },
        {
          "page": 15,
          "file": "p15.jpg",
          "bytes": 76111
        },
        {
          "page": 16,
          "file": "p16.jpg",
          "bytes": 117061
        },
        {
          "page": 17,
          "file": "p17.jpg",
          "bytes": 127874
        }
      ],
      "sections": {
        "1": [
          12
        ],
        "2": [
          13,
          14
        ],
        "3": [
          15,
          16
        ],
        "4": [
          17
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-15-test-1",
      "book": 15,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "jamieson"
        ],
        "2": [
          "afternoon"
        ],
        "3": [
          "communication"
        ],
        "4": [
          "week"
        ],
        "5": [
          "10",
          "ten"
        ],
        "6": [
          "suit"
        ],
        "7": [
          "passport"
        ],
        "8": [
          "personality"
        ],
        "9": [
          "feedback"
        ],
        "10": [
          "time"
        ],
        "11": [
          "A"
        ],
        "12": [
          "B"
        ],
        "13": [
          "A"
        ],
        "14": [
          "C"
        ],
        "15": [
          "river"
        ],
        "16": [
          "1422"
        ],
        "17": [
          "top"
        ],
        "18": [
          "pass"
        ],
        "19": [
          "steam"
        ],
        "20": [
          "capital"
        ],
        "21": [
          "G"
        ],
        "22": [
          "F"
        ],
        "23": [
          "A"
        ],
        "24": [
          "E"
        ],
        "25": [
          "B"
        ],
        "26": [
          "C"
        ],
        "27": [
          "C"
        ],
        "28": [
          "A"
        ],
        "29": [
          "B"
        ],
        "30": [
          "D"
        ],
        "31": [
          "shelter"
        ],
        "32": [
          "oil"
        ],
        "33": [
          "roads"
        ],
        "34": [
          "insects"
        ],
        "35": [
          "grass",
          "grasses"
        ],
        "36": [
          "water"
        ],
        "37": [
          "soil"
        ],
        "38": [
          "dry"
        ],
        "39": [
          "simple"
        ],
        "40": [
          "nest",
          "nests"
        ]
      },
      "eitherOrder": [
        [
          29,
          30
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-15-test-2",
      "book": 15,
      "test": 2,
      "title": "剑桥雅思 15 · Test 2",
      "pdf": "Cambridge-IELTS-15.pdf",
      "pages": [
        {
          "page": 33,
          "file": "p33.jpg",
          "bytes": 113067
        },
        {
          "page": 34,
          "file": "p34.jpg",
          "bytes": 80247
        },
        {
          "page": 35,
          "file": "p35.jpg",
          "bytes": 81644
        },
        {
          "page": 36,
          "file": "p36.jpg",
          "bytes": 81810
        },
        {
          "page": 37,
          "file": "p37.jpg",
          "bytes": 72789
        },
        {
          "page": 38,
          "file": "p38.jpg",
          "bytes": 140886
        }
      ],
      "sections": {
        "1": [
          33
        ],
        "2": [
          34,
          35
        ],
        "3": [
          36
        ],
        "4": [
          37,
          38
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-15-test-2",
      "book": 15,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "eustatis"
        ],
        "2": [
          "review"
        ],
        "3": [
          "dance"
        ],
        "4": [
          "chat"
        ],
        "5": [
          "healthy"
        ],
        "6": [
          "posters"
        ],
        "7": [
          "wood"
        ],
        "8": [
          "lake"
        ],
        "9": [
          "insects"
        ],
        "10": [
          "blog"
        ],
        "11": [
          "C"
        ],
        "12": [
          "A"
        ],
        "13": [
          "B"
        ],
        "14": [
          "C"
        ],
        "15": [
          "E"
        ],
        "16": [
          "C"
        ],
        "17": [
          "B"
        ],
        "18": [
          "A"
        ],
        "19": [
          "G"
        ],
        "20": [
          "D"
        ],
        "21": [
          "B"
        ],
        "22": [
          "D"
        ],
        "23": [
          "B"
        ],
        "24": [
          "C"
        ],
        "25": [
          "G"
        ],
        "26": [
          "B"
        ],
        "27": [
          "D"
        ],
        "28": [
          "C"
        ],
        "29": [
          "H"
        ],
        "30": [
          "F"
        ],
        "31": [
          "irrigation"
        ],
        "32": [
          "women"
        ],
        "33": [
          "wire",
          "wires"
        ],
        "34": [
          "seed",
          "seeds"
        ],
        "35": [
          "posts"
        ],
        "36": [
          "transport"
        ],
        "37": [
          "preservation"
        ],
        "38": [
          "fish",
          "fishes"
        ],
        "39": [
          "bees"
        ],
        "40": [
          "design"
        ]
      },
      "eitherOrder": [
        [
          21,
          22
        ],
        [
          23,
          24
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-15-test-3",
      "book": 15,
      "test": 3,
      "title": "剑桥雅思 15 · Test 3",
      "pdf": "Cambridge-IELTS-15.pdf",
      "pages": [
        {
          "page": 54,
          "file": "p54.jpg",
          "bytes": 83808
        },
        {
          "page": 55,
          "file": "p55.jpg",
          "bytes": 67420
        },
        {
          "page": 56,
          "file": "p56.jpg",
          "bytes": 99987
        },
        {
          "page": 57,
          "file": "p57.jpg",
          "bytes": 70856
        },
        {
          "page": 58,
          "file": "p58.jpg",
          "bytes": 105423
        },
        {
          "page": 59,
          "file": "p59.jpg",
          "bytes": 120146
        }
      ],
      "sections": {
        "1": [
          54,
          55
        ],
        "2": [
          56,
          57
        ],
        "3": [
          58
        ],
        "4": [
          59
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-15-test-3",
      "book": 15,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "furniture"
        ],
        "2": [
          "meetings"
        ],
        "3": [
          "diary"
        ],
        "4": [
          "detail",
          "details"
        ],
        "5": [
          "1 year",
          "one year",
          "1",
          "one"
        ],
        "6": [
          "deliveries"
        ],
        "7": [
          "tidy"
        ],
        "8": [
          "team"
        ],
        "9": [
          "heavy"
        ],
        "10": [
          "customer"
        ],
        "11": [
          "B"
        ],
        "12": [
          "A"
        ],
        "13": [
          "C"
        ],
        "14": [
          "B"
        ],
        "15": [
          "C"
        ],
        "16": [
          "B"
        ],
        "17": [
          "B"
        ],
        "18": [
          "D"
        ],
        "19": [
          "A"
        ],
        "20": [
          "E"
        ],
        "21": [
          "page"
        ],
        "22": [
          "size"
        ],
        "23": [
          "graphic",
          "graphics"
        ],
        "24": [
          "structure"
        ],
        "25": [
          "purpose"
        ],
        "26": [
          "assumption",
          "assumptions"
        ],
        "27": [
          "A"
        ],
        "28": [
          "C"
        ],
        "29": [
          "C"
        ],
        "30": [
          "B"
        ],
        "31": [
          "mud"
        ],
        "32": [
          "clay"
        ],
        "33": [
          "metal"
        ],
        "34": [
          "hair"
        ],
        "35": [
          "bath",
          "baths"
        ],
        "36": [
          "disease",
          "diseases"
        ],
        "37": [
          "perfume"
        ],
        "38": [
          "salt"
        ],
        "39": [
          "science"
        ],
        "40": [
          "tax"
        ]
      },
      "eitherOrder": [
        [
          17,
          18
        ],
        [
          19,
          20
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-15-test-4",
      "book": 15,
      "test": 4,
      "title": "剑桥雅思 15 · Test 4",
      "pdf": "Cambridge-IELTS-15.pdf",
      "pages": [
        {
          "page": 76,
          "file": "p76.jpg",
          "bytes": 115065
        },
        {
          "page": 77,
          "file": "p77.jpg",
          "bytes": 88946
        },
        {
          "page": 78,
          "file": "p78.jpg",
          "bytes": 74411
        },
        {
          "page": 79,
          "file": "p79.jpg",
          "bytes": 97187
        },
        {
          "page": 80,
          "file": "p80.jpg",
          "bytes": 57384
        },
        {
          "page": 81,
          "file": "p81.jpg",
          "bytes": 130333
        }
      ],
      "sections": {
        "1": [
          76
        ],
        "2": [
          77,
          78
        ],
        "3": [
          79,
          80
        ],
        "4": [
          81
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-15-test-4",
      "book": 15,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "journalist"
        ],
        "2": [
          "shopping"
        ],
        "3": [
          "staunfirth"
        ],
        "4": [
          "return"
        ],
        "5": [
          "23.70",
          "23,70",
          "£23.70"
        ],
        "6": [
          "online"
        ],
        "7": [
          "delay"
        ],
        "8": [
          "information"
        ],
        "9": [
          "platform",
          "platforms"
        ],
        "10": [
          "parking"
        ],
        "11": [
          "D"
        ],
        "12": [
          "C"
        ],
        "13": [
          "G"
        ],
        "14": [
          "H"
        ],
        "15": [
          "A"
        ],
        "16": [
          "E"
        ],
        "17": [
          "A"
        ],
        "18": [
          "D"
        ],
        "19": [
          "A"
        ],
        "20": [
          "C"
        ],
        "21": [
          "B"
        ],
        "22": [
          "A"
        ],
        "23": [
          "B"
        ],
        "24": [
          "A"
        ],
        "25": [
          "A"
        ],
        "26": [
          "A"
        ],
        "27": [
          "B"
        ],
        "28": [
          "B"
        ],
        "29": [
          "A"
        ],
        "30": [
          "C"
        ],
        "31": [
          "wealth"
        ],
        "32": [
          "technology"
        ],
        "33": [
          "power"
        ],
        "34": [
          "textile",
          "textiles"
        ],
        "35": [
          "machines"
        ],
        "36": [
          "newspapers"
        ],
        "37": [
          "local"
        ],
        "38": [
          "lighting"
        ],
        "39": [
          "windows"
        ],
        "40": [
          "advertising"
        ]
      },
      "eitherOrder": [
        [
          17,
          18
        ],
        [
          19,
          20
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-16-test-1",
      "book": 16,
      "test": 1,
      "title": "剑桥雅思 16 · Test 1",
      "pdf": "Cambridge-IELTS-16.pdf",
      "pages": [
        {
          "page": 12,
          "file": "p12.jpg",
          "bytes": 87867
        },
        {
          "page": 13,
          "file": "p13.jpg",
          "bytes": 53441
        },
        {
          "page": 14,
          "file": "p14.jpg",
          "bytes": 65547
        },
        {
          "page": 15,
          "file": "p15.jpg",
          "bytes": 62085
        },
        {
          "page": 16,
          "file": "p16.jpg",
          "bytes": 60987
        },
        {
          "page": 17,
          "file": "p17.jpg",
          "bytes": 124175
        }
      ],
      "sections": {
        "1": [
          12
        ],
        "2": [
          13,
          14
        ],
        "3": [
          15,
          16
        ],
        "4": [
          17
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-16-test-1",
      "book": 16,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "egg"
        ],
        "2": [
          "tower"
        ],
        "3": [
          "car"
        ],
        "4": [
          "animals"
        ],
        "5": [
          "bridge"
        ],
        "6": [
          "movie",
          "film"
        ],
        "7": [
          "decorate"
        ],
        "8": [
          "wednesdays",
          "wednesday"
        ],
        "9": [
          "fradstone"
        ],
        "10": [
          "parking"
        ],
        "11": [
          "C"
        ],
        "12": [
          "A"
        ],
        "13": [
          "B"
        ],
        "14": [
          "C"
        ],
        "15": [
          "H"
        ],
        "16": [
          "C"
        ],
        "17": [
          "G"
        ],
        "18": [
          "B"
        ],
        "19": [
          "I"
        ],
        "20": [
          "A"
        ],
        "21": [
          "C",
          "E"
        ],
        "22": [
          "E",
          "C"
        ],
        "23": [
          "B",
          "E"
        ],
        "24": [
          "E",
          "B"
        ],
        "25": [
          "D"
        ],
        "26": [
          "C"
        ],
        "27": [
          "A"
        ],
        "28": [
          "H"
        ],
        "29": [
          "F"
        ],
        "30": [
          "G"
        ],
        "31": [
          "practical"
        ],
        "32": [
          "publication"
        ],
        "33": [
          "choices"
        ],
        "34": [
          "negative"
        ],
        "35": [
          "play"
        ],
        "36": [
          "capitalism"
        ],
        "37": [
          "depression"
        ],
        "38": [
          "logic"
        ],
        "39": [
          "opportunity"
        ],
        "40": [
          "practice",
          "practise"
        ]
      },
      "eitherOrder": [
        [
          21,
          22
        ],
        [
          23,
          24
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-16-test-2",
      "book": 16,
      "test": 2,
      "title": "剑桥雅思 16 · Test 2",
      "pdf": "Cambridge-IELTS-16.pdf",
      "pages": [
        {
          "page": 34,
          "file": "p34.jpg",
          "bytes": 97652
        },
        {
          "page": 35,
          "file": "p35.jpg",
          "bytes": 79976
        },
        {
          "page": 36,
          "file": "p36.jpg",
          "bytes": 64075
        },
        {
          "page": 37,
          "file": "p37.jpg",
          "bytes": 74874
        },
        {
          "page": 38,
          "file": "p38.jpg",
          "bytes": 83912
        },
        {
          "page": 39,
          "file": "p39.jpg",
          "bytes": 110775
        }
      ],
      "sections": {
        "1": [
          34
        ],
        "2": [
          35,
          36
        ],
        "3": [
          37,
          38
        ],
        "4": [
          39
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-16-test-2",
      "book": 16,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "frame"
        ],
        "2": [
          "195"
        ],
        "3": [
          "payment"
        ],
        "4": [
          "grandparents"
        ],
        "5": [
          "colour",
          "color"
        ],
        "6": [
          "hand"
        ],
        "7": [
          "background"
        ],
        "8": [
          "focus"
        ],
        "9": [
          "ten",
          "10 days",
          "ten days"
        ],
        "10": [
          "plastic"
        ],
        "11": [
          "C"
        ],
        "12": [
          "B"
        ],
        "13": [
          "A"
        ],
        "14": [
          "A"
        ],
        "15": [
          "C"
        ],
        "16": [
          "D"
        ],
        "17": [
          "A"
        ],
        "18": [
          "B"
        ],
        "19": [
          "B",
          "C"
        ],
        "20": [
          "C",
          "B"
        ],
        "21": [
          "B"
        ],
        "22": [
          "A"
        ],
        "23": [
          "C"
        ],
        "24": [
          "C"
        ],
        "25": [
          "history"
        ],
        "26": [
          "paper"
        ],
        "27": [
          "humans",
          "people"
        ],
        "28": [
          "stress"
        ],
        "29": [
          "graph"
        ],
        "30": [
          "evaluate"
        ],
        "31": [
          "creativity"
        ],
        "32": [
          "therapy"
        ],
        "33": [
          "fitness"
        ],
        "34": [
          "balance"
        ],
        "35": [
          "brain"
        ],
        "36": [
          "motivation"
        ],
        "37": [
          "isolation"
        ],
        "38": [
          "calories"
        ],
        "39": [
          "obesity"
        ],
        "40": [
          "habit"
        ]
      },
      "eitherOrder": [
        [
          19,
          20
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-16-test-3",
      "book": 16,
      "test": 3,
      "title": "剑桥雅思 16 · Test 3",
      "pdf": "Cambridge-IELTS-16.pdf",
      "pages": [
        {
          "page": 57,
          "file": "p57.jpg",
          "bytes": 91415
        },
        {
          "page": 58,
          "file": "p58.jpg",
          "bytes": 59183
        },
        {
          "page": 59,
          "file": "p59.jpg",
          "bytes": 64561
        },
        {
          "page": 60,
          "file": "p60.jpg",
          "bytes": 66436
        },
        {
          "page": 61,
          "file": "p61.jpg",
          "bytes": 106483
        },
        {
          "page": 62,
          "file": "p62.jpg",
          "bytes": 93410
        }
      ],
      "sections": {
        "1": [
          57
        ],
        "2": [
          58,
          59
        ],
        "3": [
          60,
          61
        ],
        "4": [
          62
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-16-test-3",
      "book": 16,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "park"
        ],
        "2": [
          "blue"
        ],
        "3": [
          "reference"
        ],
        "4": [
          "story"
        ],
        "5": [
          "rain"
        ],
        "6": [
          "snack"
        ],
        "7": [
          "medication"
        ],
        "8": [
          "helmet"
        ],
        "9": [
          "tent"
        ],
        "10": [
          "199"
        ],
        "11": [
          "A",
          "C"
        ],
        "12": [
          "C",
          "A"
        ],
        "13": [
          "B",
          "C"
        ],
        "14": [
          "C",
          "B"
        ],
        "15": [
          "D"
        ],
        "16": [
          "F"
        ],
        "17": [
          "A"
        ],
        "18": [
          "H"
        ],
        "19": [
          "C"
        ],
        "20": [
          "G"
        ],
        "21": [
          "C",
          "D"
        ],
        "22": [
          "D",
          "C"
        ],
        "23": [
          "C",
          "E"
        ],
        "24": [
          "E",
          "C"
        ],
        "25": [
          "C"
        ],
        "26": [
          "A"
        ],
        "27": [
          "B"
        ],
        "28": [
          "A"
        ],
        "29": [
          "A"
        ],
        "30": [
          "C"
        ],
        "31": [
          "grandmother"
        ],
        "32": [
          "decade"
        ],
        "33": [
          "equipment"
        ],
        "34": [
          "economic"
        ],
        "35": [
          "basic"
        ],
        "36": [
          "round"
        ],
        "37": [
          "bone"
        ],
        "38": [
          "rough"
        ],
        "39": [
          "style"
        ],
        "40": [
          "sheep"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ],
        [
          13,
          14
        ],
        [
          21,
          22
        ],
        [
          23,
          24
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-16-test-4",
      "book": 16,
      "test": 4,
      "title": "剑桥雅思 16 · Test 4",
      "pdf": "Cambridge-IELTS-16.pdf",
      "pages": [
        {
          "page": 78,
          "file": "p78.jpg",
          "bytes": 78729
        },
        {
          "page": 79,
          "file": "p79.jpg",
          "bytes": 77538
        },
        {
          "page": 80,
          "file": "p80.jpg",
          "bytes": 67926
        },
        {
          "page": 81,
          "file": "p81.jpg",
          "bytes": 59981
        },
        {
          "page": 82,
          "file": "p82.jpg",
          "bytes": 66705
        },
        {
          "page": 83,
          "file": "p83.jpg",
          "bytes": 114196
        }
      ],
      "sections": {
        "1": [
          78
        ],
        "2": [
          79,
          80
        ],
        "3": [
          81,
          82
        ],
        "4": [
          83
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-16-test-4",
      "book": 16,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "28th"
        ],
        "2": [
          "550"
        ],
        "3": [
          "chervil"
        ],
        "4": [
          "garage"
        ],
        "5": [
          "garden"
        ],
        "6": [
          "parking"
        ],
        "7": [
          "wood"
        ],
        "8": [
          "bridge"
        ],
        "9": [
          "monument"
        ],
        "10": [
          "march"
        ],
        "11": [
          "C"
        ],
        "12": [
          "A"
        ],
        "13": [
          "B"
        ],
        "14": [
          "B"
        ],
        "15": [
          "C"
        ],
        "16": [
          "F"
        ],
        "17": [
          "A"
        ],
        "18": [
          "I"
        ],
        "19": [
          "E"
        ],
        "20": [
          "H"
        ],
        "21": [
          "B",
          "C"
        ],
        "22": [
          "C",
          "B"
        ],
        "23": [
          "B",
          "C"
        ],
        "24": [
          "C",
          "B"
        ],
        "25": [
          "C"
        ],
        "26": [
          "F"
        ],
        "27": [
          "D"
        ],
        "28": [
          "E"
        ],
        "29": [
          "B"
        ],
        "30": [
          "A"
        ],
        "31": [
          "spice",
          "spices"
        ],
        "32": [
          "colony",
          "settlement"
        ],
        "33": [
          "fat"
        ],
        "34": [
          "head"
        ],
        "35": [
          "movement"
        ],
        "36": [
          "balance",
          "balancing"
        ],
        "37": [
          "brain"
        ],
        "38": [
          "smell"
        ],
        "39": [
          "rats"
        ],
        "40": [
          "forest"
        ]
      },
      "eitherOrder": [
        [
          21,
          22
        ],
        [
          23,
          24
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-17-test-1",
      "book": 17,
      "test": 1,
      "title": "剑桥雅思 17 · Test 1",
      "pdf": "Cambridge-IELTS-17.pdf",
      "pages": [
        {
          "page": 3,
          "file": "p3.jpg",
          "bytes": 100317
        },
        {
          "page": 4,
          "file": "p4.jpg",
          "bytes": 75819
        },
        {
          "page": 5,
          "file": "p5.jpg",
          "bytes": 82755
        },
        {
          "page": 6,
          "file": "p6.jpg",
          "bytes": 146904
        },
        {
          "page": 7,
          "file": "p7.jpg",
          "bytes": 87163
        },
        {
          "page": 8,
          "file": "p8.jpg",
          "bytes": 143963
        }
      ],
      "sections": {
        "1": [
          3
        ],
        "2": [
          4,
          5
        ],
        "3": [
          6,
          7
        ],
        "4": [
          8
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-17-test-1",
      "book": 17,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "litter"
        ],
        "2": [
          "dogs"
        ],
        "3": [
          "insects"
        ],
        "4": [
          "butterflies"
        ],
        "5": [
          "wall"
        ],
        "6": [
          "island"
        ],
        "7": [
          "boots"
        ],
        "8": [
          "beginners"
        ],
        "9": [
          "spoons"
        ],
        "10": [
          "35",
          "thirty five",
          "thirty-five"
        ],
        "11": [
          "A"
        ],
        "12": [
          "C"
        ],
        "13": [
          "B"
        ],
        "14": [
          "B"
        ],
        "15": [
          "A",
          "D"
        ],
        "16": [
          "D",
          "A"
        ],
        "17": [
          "B",
          "C"
        ],
        "18": [
          "C",
          "B"
        ],
        "19": [
          "D",
          "E"
        ],
        "20": [
          "E",
          "D"
        ],
        "21": [
          "A"
        ],
        "22": [
          "B"
        ],
        "23": [
          "B"
        ],
        "24": [
          "A"
        ],
        "25": [
          "C"
        ],
        "26": [
          "C"
        ],
        "27": [
          "A"
        ],
        "28": [
          "E"
        ],
        "29": [
          "F"
        ],
        "30": [
          "C"
        ],
        "31": [
          "puzzle"
        ],
        "32": [
          "logic"
        ],
        "33": [
          "confusion"
        ],
        "34": [
          "meditation"
        ],
        "35": [
          "stone"
        ],
        "36": [
          "coins"
        ],
        "37": [
          "tree"
        ],
        "38": [
          "breathing"
        ],
        "39": [
          "paper"
        ],
        "40": [
          "anxiety"
        ]
      },
      "eitherOrder": [
        [
          15,
          16
        ],
        [
          17,
          18
        ],
        [
          19,
          20
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-17-test-2",
      "book": 17,
      "test": 2,
      "title": "剑桥雅思 17 · Test 2",
      "pdf": "Cambridge-IELTS-17.pdf",
      "pages": [
        {
          "page": 24,
          "file": "p24.jpg",
          "bytes": 117472
        },
        {
          "page": 25,
          "file": "p25.jpg",
          "bytes": 78169
        },
        {
          "page": 26,
          "file": "p26.jpg",
          "bytes": 70006
        },
        {
          "page": 27,
          "file": "p27.jpg",
          "bytes": 120854
        },
        {
          "page": 28,
          "file": "p28.jpg",
          "bytes": 72592
        },
        {
          "page": 29,
          "file": "p29.jpg",
          "bytes": 144648
        }
      ],
      "sections": {
        "1": [
          24,
          25
        ],
        "2": [
          26
        ],
        "3": [
          27,
          28
        ],
        "4": [
          29
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-17-test-2",
      "book": 17,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "collecting"
        ],
        "2": [
          "records"
        ],
        "3": [
          "west"
        ],
        "4": [
          "transport"
        ],
        "5": [
          "art"
        ],
        "6": [
          "hospital"
        ],
        "7": [
          "garden"
        ],
        "8": [
          "quiz"
        ],
        "9": [
          "tickets"
        ],
        "10": [
          "poster"
        ],
        "11": [
          "B"
        ],
        "12": [
          "C"
        ],
        "13": [
          "C"
        ],
        "14": [
          "B"
        ],
        "15": [
          "D"
        ],
        "16": [
          "C"
        ],
        "17": [
          "G"
        ],
        "18": [
          "A"
        ],
        "19": [
          "E"
        ],
        "20": [
          "F"
        ],
        "21": [
          "D",
          "E"
        ],
        "22": [
          "E",
          "D"
        ],
        "23": [
          "D"
        ],
        "24": [
          "C"
        ],
        "25": [
          "A"
        ],
        "26": [
          "E"
        ],
        "27": [
          "F"
        ],
        "28": [
          "B"
        ],
        "29": [
          "C"
        ],
        "30": [
          "C"
        ],
        "31": [
          "321,000",
          "321000"
        ],
        "32": [
          "vocabulary"
        ],
        "33": [
          "podcast"
        ],
        "34": [
          "smartphones",
          "smartphone"
        ],
        "35": [
          "bilingual"
        ],
        "36": [
          "playground"
        ],
        "37": [
          "picture"
        ],
        "38": [
          "grammar"
        ],
        "39": [
          "identity"
        ],
        "40": [
          "fluent"
        ]
      },
      "eitherOrder": [
        [
          21,
          22
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-17-test-3",
      "book": 17,
      "test": 3,
      "title": "剑桥雅思 17 · Test 3",
      "pdf": "Cambridge-IELTS-17.pdf",
      "pages": [
        {
          "page": 46,
          "file": "p46.jpg",
          "bytes": 97451
        },
        {
          "page": 47,
          "file": "p47.jpg",
          "bytes": 109693
        },
        {
          "page": 48,
          "file": "p48.jpg",
          "bytes": 65568
        },
        {
          "page": 49,
          "file": "p49.jpg",
          "bytes": 88540
        },
        {
          "page": 50,
          "file": "p50.jpg",
          "bytes": 75836
        },
        {
          "page": 51,
          "file": "p51.jpg",
          "bytes": 154341
        }
      ],
      "sections": {
        "1": [
          46
        ],
        "2": [
          47,
          48
        ],
        "3": [
          49,
          50
        ],
        "4": [
          51
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-17-test-3",
      "book": 17,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "family"
        ],
        "2": [
          "fit"
        ],
        "3": [
          "hotels"
        ],
        "4": [
          "carrowniskey"
        ],
        "5": [
          "week"
        ],
        "6": [
          "bay"
        ],
        "7": [
          "september"
        ],
        "8": [
          "19",
          "nineteen"
        ],
        "9": [
          "30",
          "thirty"
        ],
        "10": [
          "boots"
        ],
        "11": [
          "B",
          "E"
        ],
        "12": [
          "E",
          "B"
        ],
        "13": [
          "C"
        ],
        "14": [
          "C"
        ],
        "15": [
          "A"
        ],
        "16": [
          "E"
        ],
        "17": [
          "D"
        ],
        "18": [
          "G"
        ],
        "19": [
          "F"
        ],
        "20": [
          "C"
        ],
        "21": [
          "B"
        ],
        "22": [
          "A"
        ],
        "23": [
          "A"
        ],
        "24": [
          "B"
        ],
        "25": [
          "C"
        ],
        "26": [
          "A"
        ],
        "27": [
          "D"
        ],
        "28": [
          "B"
        ],
        "29": [
          "F"
        ],
        "30": [
          "H"
        ],
        "31": [
          "mud"
        ],
        "32": [
          "feathers"
        ],
        "33": [
          "shape"
        ],
        "34": [
          "moon"
        ],
        "35": [
          "neck"
        ],
        "36": [
          "evidence"
        ],
        "37": [
          "destinations"
        ],
        "38": [
          "oceans"
        ],
        "39": [
          "recovery"
        ],
        "40": [
          "atlas"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-17-test-4",
      "book": 17,
      "test": 4,
      "title": "剑桥雅思 17 · Test 4",
      "pdf": "Cambridge-IELTS-17.pdf",
      "pages": [
        {
          "page": 68,
          "file": "p68.jpg",
          "bytes": 115176
        },
        {
          "page": 69,
          "file": "p69.jpg",
          "bytes": 89853
        },
        {
          "page": 70,
          "file": "p70.jpg",
          "bytes": 64023
        },
        {
          "page": 71,
          "file": "p71.jpg",
          "bytes": 77771
        },
        {
          "page": 72,
          "file": "p72.jpg",
          "bytes": 91128
        },
        {
          "page": 73,
          "file": "p73.jpg",
          "bytes": 162600
        }
      ],
      "sections": {
        "1": [
          68
        ],
        "2": [
          69,
          70
        ],
        "3": [
          71,
          72
        ],
        "4": [
          73
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-17-test-4",
      "book": 17,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "floor",
          "floors"
        ],
        "2": [
          "fridge"
        ],
        "3": [
          "shirts"
        ],
        "4": [
          "windows"
        ],
        "5": [
          "balcony"
        ],
        "6": [
          "electrician"
        ],
        "7": [
          "dust"
        ],
        "8": [
          "police"
        ],
        "9": [
          "training"
        ],
        "10": [
          "review"
        ],
        "11": [
          "A"
        ],
        "12": [
          "A"
        ],
        "13": [
          "A"
        ],
        "14": [
          "C"
        ],
        "15": [
          "A"
        ],
        "16": [
          "C"
        ],
        "17": [
          "B"
        ],
        "18": [
          "C"
        ],
        "19": [
          "B"
        ],
        "20": [
          "A"
        ],
        "21": [
          "C",
          "E"
        ],
        "22": [
          "E",
          "C"
        ],
        "23": [
          "A",
          "D"
        ],
        "24": [
          "D",
          "A"
        ],
        "25": [
          "B"
        ],
        "26": [
          "F"
        ],
        "27": [
          "A"
        ],
        "28": [
          "D"
        ],
        "29": [
          "C"
        ],
        "30": [
          "G"
        ],
        "31": [
          "golden"
        ],
        "32": [
          "healthy"
        ],
        "33": [
          "climate"
        ],
        "34": [
          "rock",
          "rocks"
        ],
        "35": [
          "diameter"
        ],
        "36": [
          "tube"
        ],
        "37": [
          "fire"
        ],
        "38": [
          "steam"
        ],
        "39": [
          "cloudy"
        ],
        "40": [
          "litre",
          "liter"
        ]
      },
      "eitherOrder": [
        [
          21,
          22
        ],
        [
          23,
          24
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-18-test-1",
      "book": 18,
      "test": 1,
      "title": "剑桥雅思 18 · Test 1",
      "pdf": "Cambridge-IELTS-18.pdf",
      "pages": [
        {
          "page": 12,
          "file": "p12.jpg",
          "bytes": 80419
        },
        {
          "page": 13,
          "file": "p13.jpg",
          "bytes": 93260
        },
        {
          "page": 14,
          "file": "p14.jpg",
          "bytes": 62730
        },
        {
          "page": 15,
          "file": "p15.jpg",
          "bytes": 120464
        },
        {
          "page": 16,
          "file": "p16.jpg",
          "bytes": 63955
        },
        {
          "page": 17,
          "file": "p17.jpg",
          "bytes": 141001
        }
      ],
      "sections": {
        "1": [
          12
        ],
        "2": [
          13,
          14
        ],
        "3": [
          15,
          16
        ],
        "4": [
          17
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-18-test-1",
      "book": 18,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "dw30 7yz",
          "dw307yz"
        ],
        "2": [
          "24 april",
          "24th april",
          "april 24th"
        ],
        "3": [
          "dentist"
        ],
        "4": [
          "parking"
        ],
        "5": [
          "claxton"
        ],
        "6": [
          "late"
        ],
        "7": [
          "evening"
        ],
        "8": [
          "supermarket"
        ],
        "9": [
          "pollution"
        ],
        "10": [
          "storage"
        ],
        "11": [
          "C"
        ],
        "12": [
          "A"
        ],
        "13": [
          "A"
        ],
        "14": [
          "B",
          "E"
        ],
        "15": [
          "E",
          "B"
        ],
        "16": [
          "B"
        ],
        "17": [
          "G"
        ],
        "18": [
          "D"
        ],
        "19": [
          "A"
        ],
        "20": [
          "F"
        ],
        "21": [
          "A"
        ],
        "22": [
          "B"
        ],
        "23": [
          "A"
        ],
        "24": [
          "C"
        ],
        "25": [
          "B"
        ],
        "26": [
          "A"
        ],
        "27": [
          "B",
          "E"
        ],
        "28": [
          "E",
          "B"
        ],
        "29": [
          "A",
          "C"
        ],
        "30": [
          "C",
          "A"
        ],
        "31": [
          "fences"
        ],
        "32": [
          "family"
        ],
        "33": [
          "helicopters"
        ],
        "34": [
          "stress"
        ],
        "35": [
          "sides"
        ],
        "36": [
          "breathing"
        ],
        "37": [
          "feet"
        ],
        "38": [
          "employment"
        ],
        "39": [
          "weapons"
        ],
        "40": [
          "tourism"
        ]
      },
      "eitherOrder": [
        [
          14,
          15
        ],
        [
          27,
          28
        ],
        [
          29,
          30
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-18-test-2",
      "book": 18,
      "test": 2,
      "title": "剑桥雅思 18 · Test 2",
      "pdf": "Cambridge-IELTS-18.pdf",
      "pages": [
        {
          "page": 34,
          "file": "p34.jpg",
          "bytes": 58034
        },
        {
          "page": 35,
          "file": "p35.jpg",
          "bytes": 70453
        },
        {
          "page": 36,
          "file": "p36.jpg",
          "bytes": 66920
        },
        {
          "page": 37,
          "file": "p37.jpg",
          "bytes": 110256
        },
        {
          "page": 38,
          "file": "p38.jpg",
          "bytes": 109734
        },
        {
          "page": 39,
          "file": "p39.jpg",
          "bytes": 75273
        },
        {
          "page": 40,
          "file": "p40.jpg",
          "bytes": 115220
        }
      ],
      "sections": {
        "1": [
          34,
          35
        ],
        "2": [
          36,
          37
        ],
        "3": [
          38,
          39
        ],
        "4": [
          40
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-18-test-2",
      "book": 18,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "training"
        ],
        "2": [
          "discount"
        ],
        "3": [
          "taxi"
        ],
        "4": [
          "service"
        ],
        "5": [
          "english"
        ],
        "6": [
          "wivenhoe"
        ],
        "7": [
          "equipment"
        ],
        "8": [
          "9.75"
        ],
        "9": [
          "deliveries"
        ],
        "10": [
          "sunday"
        ],
        "11": [
          "B",
          "E"
        ],
        "12": [
          "E",
          "B"
        ],
        "13": [
          "B",
          "C"
        ],
        "14": [
          "C",
          "B"
        ],
        "15": [
          "G"
        ],
        "16": [
          "C"
        ],
        "17": [
          "D"
        ],
        "18": [
          "B"
        ],
        "19": [
          "H"
        ],
        "20": [
          "A"
        ],
        "21": [
          "C"
        ],
        "22": [
          "A"
        ],
        "23": [
          "B"
        ],
        "24": [
          "B"
        ],
        "25": [
          "A",
          "B"
        ],
        "26": [
          "B",
          "A"
        ],
        "27": [
          "D"
        ],
        "28": [
          "A"
        ],
        "29": [
          "C"
        ],
        "30": [
          "F"
        ],
        "31": [
          "convenient"
        ],
        "32": [
          "suits"
        ],
        "33": [
          "tailor"
        ],
        "34": [
          "profession"
        ],
        "35": [
          "visible"
        ],
        "36": [
          "string",
          "strings"
        ],
        "37": [
          "waist",
          "waists"
        ],
        "38": [
          "perfume"
        ],
        "39": [
          "image"
        ],
        "40": [
          "handbag"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ],
        [
          13,
          14
        ],
        [
          25,
          26
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-18-test-3",
      "book": 18,
      "test": 3,
      "title": "剑桥雅思 18 · Test 3",
      "pdf": "Cambridge-IELTS-18.pdf",
      "pages": [
        {
          "page": 57,
          "file": "p57.jpg",
          "bytes": 119043
        },
        {
          "page": 58,
          "file": "p58.jpg",
          "bytes": 66982
        },
        {
          "page": 59,
          "file": "p59.jpg",
          "bytes": 108577
        },
        {
          "page": 60,
          "file": "p60.jpg",
          "bytes": 57356
        },
        {
          "page": 61,
          "file": "p61.jpg",
          "bytes": 85448
        },
        {
          "page": 62,
          "file": "p62.jpg",
          "bytes": 120308
        }
      ],
      "sections": {
        "1": [
          57
        ],
        "2": [
          58,
          59
        ],
        "3": [
          60,
          61
        ],
        "4": [
          62
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-18-test-3",
      "book": 18,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "marrowfield"
        ],
        "2": [
          "relative"
        ],
        "3": [
          "socialise",
          "socialize"
        ],
        "4": [
          "full"
        ],
        "5": [
          "domestic life"
        ],
        "6": [
          "clouds"
        ],
        "7": [
          "timing"
        ],
        "8": [
          "animal magic"
        ],
        "9": [
          "animal movement",
          "movement"
        ],
        "10": [
          "dark"
        ],
        "11": [
          "B",
          "C"
        ],
        "12": [
          "C",
          "B"
        ],
        "13": [
          "B",
          "D"
        ],
        "14": [
          "D",
          "B"
        ],
        "15": [
          "C"
        ],
        "16": [
          "B"
        ],
        "17": [
          "B"
        ],
        "18": [
          "C"
        ],
        "19": [
          "A"
        ],
        "20": [
          "A"
        ],
        "21": [
          "A",
          "E"
        ],
        "22": [
          "E",
          "A"
        ],
        "23": [
          "B",
          "D"
        ],
        "24": [
          "D",
          "B"
        ],
        "25": [
          "G"
        ],
        "26": [
          "E"
        ],
        "27": [
          "B"
        ],
        "28": [
          "C"
        ],
        "29": [
          "F"
        ],
        "30": [
          "A"
        ],
        "31": [
          "technical"
        ],
        "32": [
          "cheap"
        ],
        "33": [
          "thousands"
        ],
        "34": [
          "identification"
        ],
        "35": [
          "tracking"
        ],
        "36": [
          "military"
        ],
        "37": [
          "location"
        ],
        "38": [
          "prediction"
        ],
        "39": [
          "database"
        ],
        "40": [
          "trust"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ],
        [
          13,
          14
        ],
        [
          21,
          22
        ],
        [
          23,
          24
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-18-test-4",
      "book": 18,
      "test": 4,
      "title": "剑桥雅思 18 · Test 4",
      "pdf": "Cambridge-IELTS-18.pdf",
      "pages": [
        {
          "page": 80,
          "file": "p80.jpg",
          "bytes": 76566
        },
        {
          "page": 81,
          "file": "p81.jpg",
          "bytes": 61380
        },
        {
          "page": 82,
          "file": "p82.jpg",
          "bytes": 68030
        },
        {
          "page": 83,
          "file": "p83.jpg",
          "bytes": 88430
        },
        {
          "page": 84,
          "file": "p84.jpg",
          "bytes": 68424
        },
        {
          "page": 85,
          "file": "p85.jpg",
          "bytes": 138503
        }
      ],
      "sections": {
        "1": [
          80
        ],
        "2": [
          81,
          82
        ],
        "3": [
          83,
          84
        ],
        "4": [
          85
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-18-test-4",
      "book": 18,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "receptionist"
        ],
        "2": [
          "medical"
        ],
        "3": [
          "chastons"
        ],
        "4": [
          "appointments"
        ],
        "5": [
          "database"
        ],
        "6": [
          "experience"
        ],
        "7": [
          "confident"
        ],
        "8": [
          "temporary"
        ],
        "9": [
          "1.15",
          "1:15"
        ],
        "10": [
          "parking"
        ],
        "11": [
          "B"
        ],
        "12": [
          "A"
        ],
        "13": [
          "A"
        ],
        "14": [
          "C"
        ],
        "15": [
          "F"
        ],
        "16": [
          "G"
        ],
        "17": [
          "E"
        ],
        "18": [
          "A"
        ],
        "19": [
          "C"
        ],
        "20": [
          "B"
        ],
        "21": [
          "B",
          "D"
        ],
        "22": [
          "D",
          "B"
        ],
        "23": [
          "D"
        ],
        "24": [
          "A"
        ],
        "25": [
          "C"
        ],
        "26": [
          "G"
        ],
        "27": [
          "F"
        ],
        "28": [
          "A"
        ],
        "29": [
          "B"
        ],
        "30": [
          "C"
        ],
        "31": [
          "plot"
        ],
        "32": [
          "poverty"
        ],
        "33": [
          "europe"
        ],
        "34": [
          "poetry"
        ],
        "35": [
          "drawings"
        ],
        "36": [
          "furniture"
        ],
        "37": [
          "lamps"
        ],
        "38": [
          "harbour",
          "harbor"
        ],
        "39": [
          "children"
        ],
        "40": [
          "relatives"
        ]
      },
      "eitherOrder": [
        [
          21,
          22
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-19-test-1",
      "book": 19,
      "test": 1,
      "title": "剑桥雅思 19 · Test 1",
      "pdf": "Cambridge-IELTS-19.pdf",
      "pages": [
        {
          "page": 9,
          "file": "p9.jpg",
          "bytes": 84812
        },
        {
          "page": 10,
          "file": "p10.jpg",
          "bytes": 71880
        },
        {
          "page": 11,
          "file": "p11.jpg",
          "bytes": 73720
        },
        {
          "page": 12,
          "file": "p12.jpg",
          "bytes": 60949
        },
        {
          "page": 13,
          "file": "p13.jpg",
          "bytes": 76295
        },
        {
          "page": 14,
          "file": "p14.jpg",
          "bytes": 95285
        }
      ],
      "sections": {
        "1": [
          9
        ],
        "2": [
          10,
          11
        ],
        "3": [
          12,
          13
        ],
        "4": [
          14
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-19-test-1",
      "book": 19,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "69",
          "sixty-nine",
          "sixty nine"
        ],
        "2": [
          "stream"
        ],
        "3": [
          "data"
        ],
        "4": [
          "map"
        ],
        "5": [
          "visitors"
        ],
        "6": [
          "sounds"
        ],
        "7": [
          "freedom"
        ],
        "8": [
          "skills"
        ],
        "9": [
          "4.95"
        ],
        "10": [
          "leaders"
        ],
        "11": [
          "B"
        ],
        "12": [
          "A"
        ],
        "13": [
          "B"
        ],
        "14": [
          "C"
        ],
        "15": [
          "A"
        ],
        "16": [
          "G"
        ],
        "17": [
          "C"
        ],
        "18": [
          "B"
        ],
        "19": [
          "D"
        ],
        "20": [
          "A"
        ],
        "21": [
          "B",
          "D"
        ],
        "22": [
          "D",
          "B"
        ],
        "23": [
          "A",
          "E"
        ],
        "24": [
          "E",
          "A"
        ],
        "25": [
          "D"
        ],
        "26": [
          "G"
        ],
        "27": [
          "C"
        ],
        "28": [
          "B"
        ],
        "29": [
          "F"
        ],
        "30": [
          "H"
        ],
        "31": [
          "walls"
        ],
        "32": [
          "son"
        ],
        "33": [
          "fuel"
        ],
        "34": [
          "oxygen"
        ],
        "35": [
          "rectangular"
        ],
        "36": [
          "lamps"
        ],
        "37": [
          "family"
        ],
        "38": [
          "winter"
        ],
        "39": [
          "soil"
        ],
        "40": [
          "rain"
        ]
      },
      "eitherOrder": [
        [
          21,
          22
        ],
        [
          23,
          24
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-19-test-2",
      "book": 19,
      "test": 2,
      "title": "剑桥雅思 19 · Test 2",
      "pdf": "Cambridge-IELTS-19.pdf",
      "pages": [
        {
          "page": 32,
          "file": "p32.jpg",
          "bytes": 42578
        },
        {
          "page": 33,
          "file": "p33.jpg",
          "bytes": 61117
        },
        {
          "page": 34,
          "file": "p34.jpg",
          "bytes": 85398
        },
        {
          "page": 35,
          "file": "p35.jpg",
          "bytes": 62508
        },
        {
          "page": 36,
          "file": "p36.jpg",
          "bytes": 61375
        },
        {
          "page": 37,
          "file": "p37.jpg",
          "bytes": 81166
        },
        {
          "page": 38,
          "file": "p38.jpg",
          "bytes": 94217
        }
      ],
      "sections": {
        "1": [
          32,
          33
        ],
        "2": [
          34,
          35
        ],
        "3": [
          36,
          37
        ],
        "4": [
          38
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-19-test-2",
      "book": 19,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "mathieson"
        ],
        "2": [
          "beginners"
        ],
        "3": [
          "college"
        ],
        "4": [
          "new"
        ],
        "5": [
          "11",
          "eleven",
          "11 am",
          "eleven am"
        ],
        "6": [
          "instrument"
        ],
        "7": [
          "ear"
        ],
        "8": [
          "clapping"
        ],
        "9": [
          "recording"
        ],
        "10": [
          "alone"
        ],
        "11": [
          "A"
        ],
        "12": [
          "B"
        ],
        "13": [
          "A"
        ],
        "14": [
          "B"
        ],
        "15": [
          "C"
        ],
        "16": [
          "A"
        ],
        "17": [
          "C",
          "E"
        ],
        "18": [
          "E",
          "C"
        ],
        "19": [
          "A",
          "B"
        ],
        "20": [
          "B",
          "A"
        ],
        "21": [
          "A"
        ],
        "22": [
          "B"
        ],
        "23": [
          "B"
        ],
        "24": [
          "B"
        ],
        "25": [
          "E"
        ],
        "26": [
          "B"
        ],
        "27": [
          "A"
        ],
        "28": [
          "C"
        ],
        "29": [
          "C"
        ],
        "30": [
          "A"
        ],
        "31": [
          "move"
        ],
        "32": [
          "short"
        ],
        "33": [
          "discs"
        ],
        "34": [
          "oxygen"
        ],
        "35": [
          "tube"
        ],
        "36": [
          "temperatures"
        ],
        "37": [
          "protein"
        ],
        "38": [
          "space"
        ],
        "39": [
          "seaweed"
        ],
        "40": [
          "endangered"
        ]
      },
      "eitherOrder": [
        [
          17,
          18
        ],
        [
          19,
          20
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-19-test-3",
      "book": 19,
      "test": 3,
      "title": "剑桥雅思 19 · Test 3",
      "pdf": "Cambridge-IELTS-19.pdf",
      "pages": [
        {
          "page": 54,
          "file": "p54.jpg",
          "bytes": 54034
        },
        {
          "page": 55,
          "file": "p55.jpg",
          "bytes": 44608
        },
        {
          "page": 56,
          "file": "p56.jpg",
          "bytes": 61023
        },
        {
          "page": 57,
          "file": "p57.jpg",
          "bytes": 57146
        },
        {
          "page": 58,
          "file": "p58.jpg",
          "bytes": 100270
        },
        {
          "page": 59,
          "file": "p59.jpg",
          "bytes": 72312
        },
        {
          "page": 60,
          "file": "p60.jpg",
          "bytes": 104384
        }
      ],
      "sections": {
        "1": [
          54,
          55
        ],
        "2": [
          56,
          57
        ],
        "3": [
          58,
          59
        ],
        "4": [
          60
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-19-test-3",
      "book": 19,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "harbour",
          "harbor"
        ],
        "2": [
          "bridge"
        ],
        "3": [
          "3.30",
          "three thirty",
          "half three",
          "half past three",
          "3:30"
        ],
        "4": [
          "rose"
        ],
        "5": [
          "sign"
        ],
        "6": [
          "purple"
        ],
        "7": [
          "samphire"
        ],
        "8": [
          "melon"
        ],
        "9": [
          "coconut"
        ],
        "10": [
          "strawberry"
        ],
        "11": [
          "C"
        ],
        "12": [
          "D"
        ],
        "13": [
          "F"
        ],
        "14": [
          "G"
        ],
        "15": [
          "B"
        ],
        "16": [
          "H"
        ],
        "17": [
          "D",
          "E"
        ],
        "18": [
          "E",
          "D"
        ],
        "19": [
          "B",
          "C"
        ],
        "20": [
          "C",
          "B"
        ],
        "21": [
          "C"
        ],
        "22": [
          "B"
        ],
        "23": [
          "A"
        ],
        "24": [
          "A"
        ],
        "25": [
          "C"
        ],
        "26": [
          "C"
        ],
        "27": [
          "H"
        ],
        "28": [
          "E"
        ],
        "29": [
          "B"
        ],
        "30": [
          "F"
        ],
        "31": [
          "clothing"
        ],
        "32": [
          "mouths"
        ],
        "33": [
          "salt"
        ],
        "34": [
          "toothpaste"
        ],
        "35": [
          "fertilisers",
          "fertilizers"
        ],
        "36": [
          "nutrients"
        ],
        "37": [
          "growth"
        ],
        "38": [
          "weight"
        ],
        "39": [
          "acid"
        ],
        "40": [
          "society"
        ]
      },
      "eitherOrder": [
        [
          17,
          18
        ],
        [
          19,
          20
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-19-test-4",
      "book": 19,
      "test": 4,
      "title": "剑桥雅思 19 · Test 4",
      "pdf": "Cambridge-IELTS-19.pdf",
      "pages": [
        {
          "page": 77,
          "file": "p77.jpg",
          "bytes": 91038
        },
        {
          "page": 78,
          "file": "p78.jpg",
          "bytes": 53328
        },
        {
          "page": 79,
          "file": "p79.jpg",
          "bytes": 61861
        },
        {
          "page": 80,
          "file": "p80.jpg",
          "bytes": 73471
        },
        {
          "page": 81,
          "file": "p81.jpg",
          "bytes": 50141
        },
        {
          "page": 82,
          "file": "p82.jpg",
          "bytes": 122996
        }
      ],
      "sections": {
        "1": [
          77
        ],
        "2": [
          78,
          79
        ],
        "3": [
          80,
          81
        ],
        "4": [
          82
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-19-test-4",
      "book": 19,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "kaeden"
        ],
        "2": [
          "locker",
          "lockers"
        ],
        "3": [
          "passport"
        ],
        "4": [
          "uniform"
        ],
        "5": [
          "third",
          "3rd"
        ],
        "6": [
          "0412 665 903",
          "0412665903"
        ],
        "7": [
          "yellow"
        ],
        "8": [
          "plastic"
        ],
        "9": [
          "ice"
        ],
        "10": [
          "gloves"
        ],
        "11": [
          "C",
          "E"
        ],
        "12": [
          "E",
          "C"
        ],
        "13": [
          "A",
          "D"
        ],
        "14": [
          "D",
          "A"
        ],
        "15": [
          "A"
        ],
        "16": [
          "B"
        ],
        "17": [
          "C"
        ],
        "18": [
          "A"
        ],
        "19": [
          "C"
        ],
        "20": [
          "B"
        ],
        "21": [
          "A"
        ],
        "22": [
          "C"
        ],
        "23": [
          "A"
        ],
        "24": [
          "B"
        ],
        "25": [
          "C"
        ],
        "26": [
          "D"
        ],
        "27": [
          "F"
        ],
        "28": [
          "A"
        ],
        "29": [
          "C"
        ],
        "30": [
          "G"
        ],
        "31": [
          "competition"
        ],
        "32": [
          "food"
        ],
        "33": [
          "disease"
        ],
        "34": [
          "agriculture"
        ],
        "35": [
          "maps"
        ],
        "36": [
          "cattle"
        ],
        "37": [
          "speed"
        ],
        "38": [
          "monkeys"
        ],
        "39": [
          "fishing"
        ],
        "40": [
          "flooding"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ],
        [
          13,
          14
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-20-test-1",
      "book": 20,
      "test": 1,
      "title": "剑桥雅思 20 · Test 1",
      "pdf": "Cambridge-IELTS-20.pdf",
      "pages": [
        {
          "page": 3,
          "file": "p3.jpg",
          "bytes": 114754
        },
        {
          "page": 4,
          "file": "p4.jpg",
          "bytes": 146738
        },
        {
          "page": 5,
          "file": "p5.jpg",
          "bytes": 98680
        },
        {
          "page": 6,
          "file": "p6.jpg",
          "bytes": 139444
        },
        {
          "page": 7,
          "file": "p7.jpg",
          "bytes": 152386
        },
        {
          "page": 8,
          "file": "p8.jpg",
          "bytes": 158935
        },
        {
          "page": 9,
          "file": "p9.jpg",
          "bytes": 73662
        }
      ],
      "sections": {
        "1": [
          3
        ],
        "2": [
          4,
          5
        ],
        "3": [
          6,
          7
        ],
        "4": [
          8,
          9
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-20-test-1",
      "book": 20,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "fish"
        ],
        "2": [
          "roof"
        ],
        "3": [
          "spanish"
        ],
        "4": [
          "vegetarians"
        ],
        "5": [
          "audley"
        ],
        "6": [
          "hotel"
        ],
        "7": [
          "reviews"
        ],
        "8": [
          "local"
        ],
        "9": [
          "30",
          "thirty"
        ],
        "10": [
          "average"
        ],
        "11": [
          "A"
        ],
        "12": [
          "B"
        ],
        "13": [
          "C"
        ],
        "14": [
          "A"
        ],
        "15": [
          "B"
        ],
        "16": [
          "C"
        ],
        "17": [
          "A",
          "E"
        ],
        "18": [
          "E",
          "A"
        ],
        "19": [
          "C",
          "E"
        ],
        "20": [
          "E",
          "C"
        ],
        "21": [
          "C",
          "E"
        ],
        "22": [
          "E",
          "C"
        ],
        "23": [
          "A",
          "C"
        ],
        "24": [
          "C",
          "A"
        ],
        "25": [
          "A",
          "B"
        ],
        "26": [
          "B",
          "A"
        ],
        "27": [
          "A"
        ],
        "28": [
          "B"
        ],
        "29": [
          "A"
        ],
        "30": [
          "C"
        ],
        "31": [
          "factories"
        ],
        "32": [
          "dead"
        ],
        "33": [
          "whale"
        ],
        "34": [
          "apartments"
        ],
        "35": [
          "park"
        ],
        "36": [
          "art"
        ],
        "37": [
          "beaches"
        ],
        "38": [
          "ferry"
        ],
        "39": [
          "bikes"
        ],
        "40": [
          "drone"
        ]
      },
      "eitherOrder": [
        [
          17,
          18
        ],
        [
          19,
          20
        ],
        [
          21,
          22
        ],
        [
          23,
          24
        ],
        [
          25,
          26
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-20-test-2",
      "book": 20,
      "test": 2,
      "title": "剑桥雅思 20 · Test 2",
      "pdf": "Cambridge-IELTS-20.pdf",
      "pages": [
        {
          "page": 39,
          "file": "p39.jpg",
          "bytes": 131443
        },
        {
          "page": 40,
          "file": "p40.jpg",
          "bytes": 66955
        },
        {
          "page": 41,
          "file": "p41.jpg",
          "bytes": 125621
        },
        {
          "page": 42,
          "file": "p42.jpg",
          "bytes": 104393
        },
        {
          "page": 43,
          "file": "p43.jpg",
          "bytes": 154884
        },
        {
          "page": 44,
          "file": "p44.jpg",
          "bytes": 102112
        },
        {
          "page": 45,
          "file": "p45.jpg",
          "bytes": 172665
        }
      ],
      "sections": {
        "1": [
          39,
          40
        ],
        "2": [
          41,
          42
        ],
        "3": [
          43,
          44
        ],
        "4": [
          45
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-20-test-2",
      "book": 20,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "break"
        ],
        "2": [
          "time"
        ],
        "3": [
          "shower"
        ],
        "4": [
          "money"
        ],
        "5": [
          "memory"
        ],
        "6": [
          "lifting"
        ],
        "7": [
          "fall"
        ],
        "8": [
          "taxi"
        ],
        "9": [
          "insurance"
        ],
        "10": [
          "stress"
        ],
        "11": [
          "D"
        ],
        "12": [
          "I"
        ],
        "13": [
          "H"
        ],
        "14": [
          "E"
        ],
        "15": [
          "A"
        ],
        "16": [
          "B"
        ],
        "17": [
          "B"
        ],
        "18": [
          "A"
        ],
        "19": [
          "B"
        ],
        "20": [
          "A"
        ],
        "21": [
          "D"
        ],
        "22": [
          "G"
        ],
        "23": [
          "B"
        ],
        "24": [
          "A"
        ],
        "25": [
          "E"
        ],
        "26": [
          "C"
        ],
        "27": [
          "A"
        ],
        "28": [
          "A"
        ],
        "29": [
          "B"
        ],
        "30": [
          "C"
        ],
        "31": [
          "photos",
          "photographs",
          "pictures"
        ],
        "32": [
          "vegan"
        ],
        "33": [
          "chefs",
          "cooks"
        ],
        "34": [
          "journalists",
          "reporters"
        ],
        "35": [
          "health"
        ],
        "36": [
          "coffee"
        ],
        "37": [
          "environment"
        ],
        "38": [
          "reputation"
        ],
        "39": [
          "price",
          "cost"
        ],
        "40": [
          "soil"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-20-test-3",
      "book": 20,
      "test": 3,
      "title": "剑桥雅思 20 · Test 3",
      "pdf": "Cambridge-IELTS-20.pdf",
      "pages": [
        {
          "page": 77,
          "file": "p77.jpg",
          "bytes": 122980
        },
        {
          "page": 78,
          "file": "p78.jpg",
          "bytes": 132219
        },
        {
          "page": 79,
          "file": "p79.jpg",
          "bytes": 64649
        },
        {
          "page": 80,
          "file": "p80.jpg",
          "bytes": 139313
        },
        {
          "page": 81,
          "file": "p81.jpg",
          "bytes": 67884
        },
        {
          "page": 82,
          "file": "p82.jpg",
          "bytes": 147589
        },
        {
          "page": 83,
          "file": "p83.jpg",
          "bytes": 137384
        },
        {
          "page": 84,
          "file": "p84.jpg",
          "bytes": 157254
        }
      ],
      "sections": {
        "1": [
          77
        ],
        "2": [
          78,
          79,
          80,
          81
        ],
        "3": [
          82,
          83
        ],
        "4": [
          84
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-20-test-3",
      "book": 20,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "239",
          "two hundred thirty-nine",
          "two hundred and thirty-nine"
        ],
        "2": [
          "modern"
        ],
        "3": [
          "lamp"
        ],
        "4": [
          "aaron"
        ],
        "5": [
          "damage"
        ],
        "6": [
          "electronic"
        ],
        "7": [
          "insurance"
        ],
        "8": [
          "space"
        ],
        "9": [
          "app"
        ],
        "10": [
          "exchanges"
        ],
        "11": [
          "B"
        ],
        "12": [
          "A"
        ],
        "13": [
          "A"
        ],
        "14": [
          "C"
        ],
        "15": [
          "B"
        ],
        "16": [
          "C"
        ],
        "17": [
          "B"
        ],
        "18": [
          "A"
        ],
        "19": [
          "G"
        ],
        "20": [
          "E"
        ],
        "21": [
          "B"
        ],
        "22": [
          "A"
        ],
        "23": [
          "C"
        ],
        "24": [
          "A"
        ],
        "25": [
          "C"
        ],
        "26": [
          "B"
        ],
        "27": [
          "F"
        ],
        "28": [
          "E"
        ],
        "29": [
          "B"
        ],
        "30": [
          "D"
        ],
        "31": [
          "adaptation"
        ],
        "32": [
          "cognitive"
        ],
        "33": [
          "desks"
        ],
        "34": [
          "taps"
        ],
        "35": [
          "blue"
        ],
        "36": [
          "voice"
        ],
        "37": [
          "pregnant"
        ],
        "38": [
          "shoulders"
        ],
        "39": [
          "police"
        ],
        "40": [
          "temperature"
        ]
      },
      "eitherOrder": []
    }
  },
  {
    "paper": {
      "id": "book-20-test-4",
      "book": 20,
      "test": 4,
      "title": "剑桥雅思 20 · Test 4",
      "pdf": "Cambridge-IELTS-20.pdf",
      "pages": [
        {
          "page": 114,
          "file": "p114.jpg",
          "bytes": 136437
        },
        {
          "page": 115,
          "file": "p115.jpg",
          "bytes": 116899
        },
        {
          "page": 116,
          "file": "p116.jpg",
          "bytes": 124264
        },
        {
          "page": 117,
          "file": "p117.jpg",
          "bytes": 131520
        },
        {
          "page": 118,
          "file": "p118.jpg",
          "bytes": 161620
        },
        {
          "page": 119,
          "file": "p119.jpg",
          "bytes": 63861
        },
        {
          "page": 120,
          "file": "p120.jpg",
          "bytes": 166158
        }
      ],
      "sections": {
        "1": [
          114
        ],
        "2": [
          115,
          116
        ],
        "3": [
          117,
          118,
          119
        ],
        "4": [
          120
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-20-test-4",
      "book": 20,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "kings",
          "king's"
        ],
        "2": [
          "125",
          "one hundred and twenty-five"
        ],
        "3": [
          "walking"
        ],
        "4": [
          "boat"
        ],
        "5": [
          "tuesday"
        ],
        "6": [
          "space"
        ],
        "7": [
          "vegetarian"
        ],
        "8": [
          "2.30",
          "two thirty"
        ],
        "9": [
          "75",
          "seventy-five"
        ],
        "10": [
          "port"
        ],
        "11": [
          "B",
          "C"
        ],
        "12": [
          "C",
          "B"
        ],
        "13": [
          "A",
          "C"
        ],
        "14": [
          "C",
          "A"
        ],
        "15": [
          "D"
        ],
        "16": [
          "F"
        ],
        "17": [
          "B"
        ],
        "18": [
          "H"
        ],
        "19": [
          "C"
        ],
        "20": [
          "G"
        ],
        "21": [
          "C",
          "E"
        ],
        "22": [
          "E",
          "C"
        ],
        "23": [
          "A",
          "C"
        ],
        "24": [
          "C",
          "A"
        ],
        "25": [
          "C"
        ],
        "26": [
          "A"
        ],
        "27": [
          "A"
        ],
        "28": [
          "B"
        ],
        "29": [
          "B"
        ],
        "30": [
          "C"
        ],
        "31": [
          "rats"
        ],
        "32": [
          "snakes"
        ],
        "33": [
          "tourism"
        ],
        "34": [
          "traffic"
        ],
        "35": [
          "rain"
        ],
        "36": [
          "poison"
        ],
        "37": [
          "building"
        ],
        "38": [
          "dog"
        ],
        "39": [
          "noise"
        ],
        "40": [
          "combination"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ],
        [
          13,
          14
        ],
        [
          21,
          22
        ],
        [
          23,
          24
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-21-test-1",
      "book": 21,
      "test": 1,
      "title": "剑桥雅思 21 · Test 1",
      "pdf": "Cambridge-IELTS-21.pdf",
      "pages": [
        {
          "page": 11,
          "file": "p11.jpg",
          "bytes": 115257
        },
        {
          "page": 12,
          "file": "p12.jpg",
          "bytes": 101432
        },
        {
          "page": 13,
          "file": "p13.jpg",
          "bytes": 45973
        },
        {
          "page": 14,
          "file": "p14.jpg",
          "bytes": 72480
        },
        {
          "page": 15,
          "file": "p15.jpg",
          "bytes": 87446
        },
        {
          "page": 16,
          "file": "p16.jpg",
          "bytes": 115992
        }
      ],
      "sections": {
        "1": [
          11
        ],
        "2": [
          12,
          13
        ],
        "3": [
          14,
          15
        ],
        "4": [
          16
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-21-test-1",
      "book": 21,
      "test": 1,
      "scored": true,
      "answers": {
        "1": [
          "10",
          "ten"
        ],
        "2": [
          "weather"
        ],
        "3": [
          "safety"
        ],
        "4": [
          "discount"
        ],
        "5": [
          "dictionary"
        ],
        "6": [
          "certificate"
        ],
        "7": [
          "towel"
        ],
        "8": [
          "cafe",
          "café"
        ],
        "9": [
          "videos"
        ],
        "10": [
          "lockers",
          "locker"
        ],
        "11": [
          "A"
        ],
        "12": [
          "B"
        ],
        "13": [
          "A"
        ],
        "14": [
          "A"
        ],
        "15": [
          "A"
        ],
        "16": [
          "C"
        ],
        "17": [
          "C"
        ],
        "18": [
          "A"
        ],
        "19": [
          "B"
        ],
        "20": [
          "C"
        ],
        "21": [
          "B",
          "D"
        ],
        "22": [
          "D",
          "B"
        ],
        "23": [
          "C",
          "E"
        ],
        "24": [
          "E",
          "C"
        ],
        "25": [
          "G"
        ],
        "26": [
          "B"
        ],
        "27": [
          "F"
        ],
        "28": [
          "H"
        ],
        "29": [
          "A"
        ],
        "30": [
          "E"
        ],
        "31": [
          "metal",
          "metals"
        ],
        "32": [
          "slow"
        ],
        "33": [
          "demand"
        ],
        "34": [
          "equator"
        ],
        "35": [
          "recycle"
        ],
        "36": [
          "fungus"
        ],
        "37": [
          "weather"
        ],
        "38": [
          "strong"
        ],
        "39": [
          "roots"
        ],
        "40": [
          "soil"
        ]
      },
      "eitherOrder": [
        [
          21,
          22
        ],
        [
          23,
          24
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-21-test-2",
      "book": 21,
      "test": 2,
      "title": "剑桥雅思 21 · Test 2",
      "pdf": "Cambridge-IELTS-21.pdf",
      "pages": [
        {
          "page": 33,
          "file": "p33.jpg",
          "bytes": 104317
        },
        {
          "page": 34,
          "file": "p34.jpg",
          "bytes": 70075
        },
        {
          "page": 35,
          "file": "p35.jpg",
          "bytes": 68035
        },
        {
          "page": 36,
          "file": "p36.jpg",
          "bytes": 95941
        },
        {
          "page": 37,
          "file": "p37.jpg",
          "bytes": 76124
        },
        {
          "page": 38,
          "file": "p38.jpg",
          "bytes": 113846
        }
      ],
      "sections": {
        "1": [
          33
        ],
        "2": [
          34,
          35
        ],
        "3": [
          36,
          37
        ],
        "4": [
          38
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-21-test-2",
      "book": 21,
      "test": 2,
      "scored": true,
      "answers": {
        "1": [
          "13th january",
          "13 january",
          "13.01",
          "13th of january"
        ],
        "2": [
          "48",
          "forty-eight",
          "forty eight"
        ],
        "3": [
          "pizza"
        ],
        "4": [
          "india"
        ],
        "5": [
          "mirror"
        ],
        "6": [
          "6th april",
          "6 april",
          "06.04",
          "6th of april"
        ],
        "7": [
          "natural"
        ],
        "8": [
          "67.50",
          "sixty-seven fifty"
        ],
        "9": [
          "shirt"
        ],
        "10": [
          "hammer"
        ],
        "11": [
          "B",
          "E"
        ],
        "12": [
          "E",
          "B"
        ],
        "13": [
          "C",
          "D"
        ],
        "14": [
          "D",
          "C"
        ],
        "15": [
          "F"
        ],
        "16": [
          "B"
        ],
        "17": [
          "D"
        ],
        "18": [
          "A"
        ],
        "19": [
          "H"
        ],
        "20": [
          "E"
        ],
        "21": [
          "B",
          "E"
        ],
        "22": [
          "E",
          "B"
        ],
        "23": [
          "C",
          "D"
        ],
        "24": [
          "D",
          "C"
        ],
        "25": [
          "A",
          "C"
        ],
        "26": [
          "C",
          "A"
        ],
        "27": [
          "C"
        ],
        "28": [
          "D"
        ],
        "29": [
          "F"
        ],
        "30": [
          "A"
        ],
        "31": [
          "pollution"
        ],
        "32": [
          "tax"
        ],
        "33": [
          "chocolate"
        ],
        "34": [
          "timing"
        ],
        "35": [
          "cost"
        ],
        "36": [
          "rules"
        ],
        "37": [
          "diving"
        ],
        "38": [
          "vegan"
        ],
        "39": [
          "wifi",
          "wi-fi"
        ],
        "40": [
          "videos"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ],
        [
          13,
          14
        ],
        [
          21,
          22
        ],
        [
          23,
          24
        ],
        [
          25,
          26
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-21-test-3",
      "book": 21,
      "test": 3,
      "title": "剑桥雅思 21 · Test 3",
      "pdf": "Cambridge-IELTS-21.pdf",
      "pages": [
        {
          "page": 55,
          "file": "p55.jpg",
          "bytes": 82081
        },
        {
          "page": 56,
          "file": "p56.jpg",
          "bytes": 52482
        },
        {
          "page": 57,
          "file": "p57.jpg",
          "bytes": 104518
        },
        {
          "page": 58,
          "file": "p58.jpg",
          "bytes": 73815
        },
        {
          "page": 59,
          "file": "p59.jpg",
          "bytes": 79681
        },
        {
          "page": 60,
          "file": "p60.jpg",
          "bytes": 140295
        }
      ],
      "sections": {
        "1": [
          55
        ],
        "2": [
          56,
          57
        ],
        "3": [
          58,
          59
        ],
        "4": [
          60
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-21-test-3",
      "book": 21,
      "test": 3,
      "scored": true,
      "answers": {
        "1": [
          "northern"
        ],
        "2": [
          "week"
        ],
        "3": [
          "250",
          "two hundred and fifty"
        ],
        "4": [
          "voucher"
        ],
        "5": [
          "window"
        ],
        "6": [
          "books"
        ],
        "7": [
          "blanket"
        ],
        "8": [
          "dolphins"
        ],
        "9": [
          "drum"
        ],
        "10": [
          "italian"
        ],
        "11": [
          "C",
          "E"
        ],
        "12": [
          "E",
          "C"
        ],
        "13": [
          "B",
          "E"
        ],
        "14": [
          "E",
          "B"
        ],
        "15": [
          "B"
        ],
        "16": [
          "C"
        ],
        "17": [
          "F"
        ],
        "18": [
          "A"
        ],
        "19": [
          "B"
        ],
        "20": [
          "D"
        ],
        "21": [
          "B",
          "D"
        ],
        "22": [
          "D",
          "B"
        ],
        "23": [
          "D",
          "E"
        ],
        "24": [
          "E",
          "D"
        ],
        "25": [
          "G"
        ],
        "26": [
          "B"
        ],
        "27": [
          "F"
        ],
        "28": [
          "A"
        ],
        "29": [
          "H"
        ],
        "30": [
          "D"
        ],
        "31": [
          "disease"
        ],
        "32": [
          "ecosystem"
        ],
        "33": [
          "holiday",
          "holidays"
        ],
        "34": [
          "pets"
        ],
        "35": [
          "sugar"
        ],
        "36": [
          "light"
        ],
        "37": [
          "virus"
        ],
        "38": [
          "behaviour",
          "behavior"
        ],
        "39": [
          "database"
        ],
        "40": [
          "photograph"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ],
        [
          13,
          14
        ],
        [
          21,
          22
        ],
        [
          23,
          24
        ]
      ]
    }
  },
  {
    "paper": {
      "id": "book-21-test-4",
      "book": 21,
      "test": 4,
      "title": "剑桥雅思 21 · Test 4",
      "pdf": "Cambridge-IELTS-21.pdf",
      "pages": [
        {
          "page": 76,
          "file": "p76.jpg",
          "bytes": 83109
        },
        {
          "page": 77,
          "file": "p77.jpg",
          "bytes": 71009
        },
        {
          "page": 78,
          "file": "p78.jpg",
          "bytes": 77962
        },
        {
          "page": 79,
          "file": "p79.jpg",
          "bytes": 66138
        },
        {
          "page": 80,
          "file": "p80.jpg",
          "bytes": 97507
        },
        {
          "page": 81,
          "file": "p81.jpg",
          "bytes": 120664
        }
      ],
      "sections": {
        "1": [
          76
        ],
        "2": [
          77,
          78
        ],
        "3": [
          79,
          80
        ],
        "4": [
          81
        ]
      },
      "questionCount": 40,
      "answerSource": "manual",
      "scored": true
    },
    "answers": {
      "id": "book-21-test-4",
      "book": 21,
      "test": 4,
      "scored": true,
      "answers": {
        "1": [
          "leigh"
        ],
        "2": [
          "motorbike"
        ],
        "3": [
          "hairdresser"
        ],
        "4": [
          "suit"
        ],
        "5": [
          "laptop"
        ],
        "6": [
          "monday"
        ],
        "7": [
          "coffee"
        ],
        "8": [
          "books"
        ],
        "9": [
          "plants"
        ],
        "10": [
          "cinema"
        ],
        "11": [
          "C",
          "E"
        ],
        "12": [
          "E",
          "C"
        ],
        "13": [
          "A",
          "B"
        ],
        "14": [
          "B",
          "A"
        ],
        "15": [
          "C"
        ],
        "16": [
          "G"
        ],
        "17": [
          "D"
        ],
        "18": [
          "A"
        ],
        "19": [
          "F"
        ],
        "20": [
          "B"
        ],
        "21": [
          "B"
        ],
        "22": [
          "A"
        ],
        "23": [
          "B"
        ],
        "24": [
          "B"
        ],
        "25": [
          "E"
        ],
        "26": [
          "I"
        ],
        "27": [
          "A"
        ],
        "28": [
          "D"
        ],
        "29": [
          "H"
        ],
        "30": [
          "G"
        ],
        "31": [
          "routine"
        ],
        "32": [
          "trials"
        ],
        "33": [
          "calming"
        ],
        "34": [
          "pillows"
        ],
        "35": [
          "anxiety"
        ],
        "36": [
          "medication"
        ],
        "37": [
          "awake"
        ],
        "38": [
          "distraction"
        ],
        "39": [
          "nature"
        ],
        "40": [
          "volume"
        ]
      },
      "eitherOrder": [
        [
          11,
          12
        ],
        [
          13,
          14
        ]
      ]
    }
  }
];
