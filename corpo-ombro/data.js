/**
 * Fonte imutável — caminhos e marcos originais da prancha.
 * Não suavizar, espelhar, redesenhar nem converter para cm/clínica.
 */
export const FONTE = Object.freeze({
  fonte: "CinesiAtlas_Tissue_Motion_Studio.html",
  espaco: Object.freeze([1270, 1216]),
  recorte: Object.freeze([593, 411, 514, 435]),
  vista: "posterior direita",
  contornos: Object.freeze([
    Object.freeze({
      id: "coluna",
      name: "Coluna visível",
      kind: "osso",
      d: "M582 312 Q610 321 680 311 L680 1195 Q666 1204 657 1191 L643 1194 Q636 1189 640 1177 L622 1173 Q615 1165 629 1158 L616 1143 Q605 1128 627 1127 L640 1126 L636 1107 Q615 1112 612 1101 Q605 1080 627 1073 L641 1069 L641 1045 Q615 1045 615 1035 L636 1018 L639 986 Q610 990 622 978 L643 961 L642 937 Q615 937 625 924 L644 901 L637 877 Q613 881 621 868 L641 847 L635 826 Q610 828 617 816 L635 795 L631 778 Q605 778 616 766 L634 745 L626 728 Q612 725 619 713 L644 694 L630 676 L648 660 L637 638 L650 615 L643 591 L655 566 L645 546 L653 524 L638 505 L645 486 L624 479 Q615 469 630 453 L621 439 L635 418 L620 402 L628 384 L604 389 Q587 386 588 368 Z",
    }),
    Object.freeze({
      id: "umerR",
      name: "Úmero direito",
      kind: "osso",
      d: "M978 571 Q993 555 1017 566 Q1033 574 1046 574 Q1058 574 1058 589 L1056 623 Q1066 724 1071 811 L1080 927 Q1082 978 1095 1015 L1113 1063 Q1126 1075 1130 1085 Q1133 1098 1119 1104 Q1110 1102 1106 1110 Q1091 1104 1083 1110 Q1070 1117 1055 1119 Q1047 1122 1044 1110 Q1022 1114 1020 1104 Q1018 1091 1023 1075 Q1042 1043 1044 997 Q1049 955 1043 897 L1031 747 Q1026 664 1004 635 Q989 627 983 623 Q982 596 978 571 Z",
    }),
    Object.freeze({
      id: "escR",
      name: "Escápula direita",
      kind: "osso",
      d: "M834 550 Q843 547 855 553 Q865 557 885 555 Q924 550 961 537 Q979 529 995 534 Q1014 538 1022 549 Q1025 554 1017 558 L993 562 Q972 568 979 587 L989 615 Q990 624 978 628 Q955 635 939 650 Q911 676 889 713 L867 752 Q855 778 847 783 Q836 786 827 768 L833 717 Q828 674 829 631 Q824 598 829 580 Q832 570 825 565 Q820 558 834 550 Z",
    }),
    Object.freeze({
      id: "trap",
      name: "Trapézio (porção visível)",
      kind: "musculo",
      d: "M680 297 Q696 295 715 298 L740 298 Q738 345 758 389 Q781 437 819 470 Q856 505 891 517 Q931 527 980 529 Q989 531 996 533 Q979 535 959 542 Q912 555 877 557 Q850 560 833 550 Q822 557 828 569 Q838 581 830 603 Q829 642 833 684 Q842 728 842 754 Q836 794 818 842 Q792 924 755 1012 Q748 985 735 960 Q709 903 705 852 Q696 799 698 731 Q697 677 715 625 Q732 587 747 563 Q754 546 732 518 Q714 495 703 463 Q686 408 683 354 Z",
    }),
    Object.freeze({
      id: "apo",
      name: "Aponeurose medial do trapézio",
      kind: "tecido",
      d: "M680 310 Q690 354 695 407 Q704 460 729 507 Q748 537 750 550 Q750 568 734 590 Q714 618 707 656 Q697 710 699 768 Q700 842 714 907 Q726 965 755 1012 Q728 1072 700 1121 L682 1154 Q683 1081 683 1023 L681 884 L680 727 L680 573 Z",
    }),
    Object.freeze({
      id: "costelas",
      name: "Caixa torácica (região)",
      kind: "regiao",
      d: "M639 472 Q584 488 538 531 L501 642 Q474 710 450 797 Q432 871 446 961 Q454 1055 490 1115 Q549 1030 638 978 L675 1034 L711 983 Q800 1034 856 1115 Q898 1060 910 961 Q935 855 906 766 L861 654 Q832 565 789 519 Q737 485 705 477 Z",
    }),
  ]),
  marcos: Object.freeze([
    Object.freeze(["medR", "Ângulo superior D", 835, 550, "osseo"]),
    Object.freeze(["infR", "Ângulo inferior D", 847, 783, "osseo"]),
    Object.freeze(["acrR", "Acrômio D", 995, 541, "osseo"]),
    Object.freeze(["gR", "Centro umeral D", 1011, 590, "estimado"]),
  ]),
});

export const ORDEM_DESENHO = Object.freeze([
  "costelas",
  "coluna",
  "apo",
  "umerR",
  "escR",
  "trap",
]);

export const MARCOS_OSSEOS = Object.freeze(["medR", "infR", "acrR"]);

export const VIEWBOX = "593 411 514 435";
export const PRESERVE = "xMidYMid meet";
export const DESVIO_X = 12;
