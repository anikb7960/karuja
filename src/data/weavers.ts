export interface WeaverProvenance {
  originKey: string;
  originLabel: string;
  cooperativeName: string;
  region: string;
  heritageMark: string;
  established: string;
  familiesCount: number;
  loomTechnique: string;
  weavingDays: string;
  signatureMotif: string;
  artisanName: string;
  artisanRole: string;
  artisanBio: string;
  clusterLore: string;
  provenanceNote: string;
  primaryHex: string;
  accentHex: string;
}

export const WEAVER_PROVENANCE_ARCHIVE: WeaverProvenance[] = [
  {
    originKey: 'varanasi',
    originLabel: 'Varanasi, Uttar Pradesh',
    cooperativeName: 'Madanpura Kadwa Karigar Sahkari Samiti',
    region: 'Old Varanasi, Uttar Pradesh',
    heritageMark: 'GI-Certified Banarasi Brocade',
    established: 'Est. 1958',
    familiesCount: 42,
    loomTechnique: 'Pit-loom Kadwa (extra-weft brocade)',
    weavingDays: '18–24 days per sari',
    signatureMotif: 'Shikargah & continuous floral jaal',
    artisanName: 'Haji Farid Ansari',
    artisanRole: 'Third-generation master weaver & jacquard card puncher',
    artisanBio:
      'Working beside his father from the age of fourteen in the narrow lanes of Madanpura, Farid oversees graph plotting, warp beaming, and real-time tensioning of pure Katan silk alongside tested silver-gilt zari.',
    clusterLore:
      'Varanasi’s silk guilds flourished along the banks of the Ganga over five centuries ago, blending Mughal botanical symmetry with local sacred geometry. Unlike powerloom cutwork, true kadwa weaving interlocks every floral motif individually by hand, leaving the reverse smooth enough to rest comfortably against heirloom skin for generations.',
    provenanceNote:
      'Each warp lot is signed by the weaving household and accompanied by a weave-card noting thread ply, zari purity, and completion date.',
    primaryHex: '#7A1C24',
    accentHex: '#C79F56',
  },
  {
    originKey: 'kanchipuram',
    originLabel: 'Kanchipuram, Tamil Nadu',
    cooperativeName: 'Kanchi Korvai Silk Weavers Guild',
    region: 'Kanchipuram, Tamil Nadu',
    heritageMark: 'GI-Certified Kanchipuram Silk',
    established: 'Est. 1964',
    familiesCount: 56,
    loomTechnique: 'Three-shuttle Korvai handloom',
    weavingDays: '14–20 days per sari',
    signatureMotif: 'Temple spire (rekku) & chakra butis',
    artisanName: 'Subramanian Pillai',
    artisanRole: 'Senior korvai loom master & natural dye archivist',
    artisanBio:
      'Subramanian leads a cooperative of family-owned throw-shuttle looms where two artisans sit shoulder to shoulder—one advancing the solid body warp and the other interlocking the contrasting zari border in rhythmic unison.',
    clusterLore:
      'Temple town legend credits Kanchipuram weavers as descendants of Sage Markanda, weaver of garments for the gods. The defining korvai join is strong enough that the border and body never tear apart independently, while twisted three-ply mulberry yarn gives the sari its signature architectural drape and luminous sheen.',
    provenanceNote:
      'Verified three-ply mulberry silk weighed before and after loom release; zari borders carry authentic silver-copper electroplated core threads.',
    primaryHex: '#105B3D',
    accentHex: '#C9A452',
  },
  {
    originKey: 'shantipur',
    originLabel: 'Shantipur, West Bengal',
    cooperativeName: 'Nadia Tant & Muslin Samabay',
    region: 'Shantipur & Phulia, West Bengal',
    heritageMark: 'GI-Protected Bengal Jamdani',
    established: 'Est. 1971',
    familiesCount: 38,
    loomTechnique: 'Discontinuous extra-weft muslin loom',
    weavingDays: '20–30 days per sari',
    signatureMotif: 'Geometric diamond (kalka) & floating paisley',
    artisanName: 'Bimala & Arun Das',
    artisanRole: 'Husband-and-wife jamdani weaving team',
    artisanBio:
      'Bimala and Arun weave without mechanical jacquards, tucking individual supplementary weft threads directly through the gossamer warp using slender wooden needles until delicate motifs appear suspended in air.',
    clusterLore:
      'Rooted in the historic muslin traditions of undivided Bengal, Jamdani—meaning "flower vase"—was once prized across royal courts for fabrics described as woven wind. Shantipur’s humid riverine air keeps ultra-fine cotton and silk yarns supple during weaving, yielding breathable saris suited to daytime rituals and warm summers.',
    provenanceNote:
      'Hand-drawn motif blueprints are archived with each loom batch, guaranteeing slight artisanal irregularities unique to the weaver’s hand.',
    primaryHex: '#3B3631',
    accentHex: '#B69A64',
  },
  {
    originKey: 'jaipur',
    originLabel: 'Jaipur, Rajasthan',
    cooperativeName: 'Amer Botanical Studio & Karkhana',
    region: 'Jaipur, Rajasthan',
    heritageMark: 'Artisan Hand-Painted Silk Guild',
    established: 'Est. 1996',
    familiesCount: 24,
    loomTechnique: 'Hand-stretched organza painting & zardozi edging',
    weavingDays: '9–12 days per sari',
    signatureMotif: 'Mughal courtyard florals & pearl scallop hem',
    artisanName: 'Meenakshi Shekhawat',
    artisanRole: 'Master textile painter & colorist',
    artisanBio:
      'Trained in miniature brushwork by her grandfather, Meenakshi stretches crisp mulberry organza across wide teak frames, mixing translucent pigment washes that keep the silk airy instead of stiff.',
    clusterLore:
      'Jaipur’s walled city has long sheltered ateliers specializing in courtly surface ornamentation—from fresco-inspired floral vines to fine pearl-bead edging. Adapting traditional pigment brushwork onto whisper-light organza allows heritage motifs to move gracefully inside modern wardrobes and daylight celebrations.',
    provenanceNote:
      'Every painted vine and scalloped pearl edge is inspected under natural courtyard daylight before hand-finishing and steaming.',
    primaryHex: '#8E5F64',
    accentHex: '#E8DDD2',
  },
  {
    originKey: 'mumbai',
    originLabel: 'Mumbai Atelier, Maharashtra',
    cooperativeName: 'Kala Ghoda Contemporary Drape House',
    region: 'Fort & Kala Ghoda, Mumbai',
    heritageMark: 'Atelier Small-Batch Edition',
    established: 'Est. 2018',
    familiesCount: 16,
    loomTechnique: 'Weighted satin crepe finishing & hand-selvedge trim',
    weavingDays: '5–8 days per sari',
    signatureMotif: 'Architectural hairline antique silver edge',
    artisanName: 'Rohan Kulkarni',
    artisanRole: 'Head pattern cutter & drape engineer',
    artisanBio:
      'Rohan combines couture bias-draping techniques with traditional Indian fall-and-pico hand finishing so every contemporary sari falls liquid-smooth without slipping during long evening events.',
    clusterLore:
      'Born in Mumbai’s historic arts district, the atelier collaborates with veteran master tailors and mill specialists to reinterpret the six-yard silhouette for minimalists. Stripping away heavy brocade exposes the pure luster and movement of high-twist satin crepe, anchored by a razor-fine zari selvedge.',
    provenanceNote:
      'Each edition is finished with hand-tacked cotton fall, precision-sealed borders, and numbered studio care tags.',
    primaryHex: '#182438',
    accentHex: '#B8C0CC',
  },
  {
    originKey: 'chanderi',
    originLabel: 'Chanderi, Madhya Pradesh',
    cooperativeName: 'Bundelkhand Chanderi Bunkar Collective',
    region: 'Chanderi, Madhya Pradesh',
    heritageMark: 'GI-Certified Chanderi Silk-Cotton',
    established: 'Est. 1979',
    familiesCount: 31,
    loomTechnique: 'Degummed silk warp with fine handspun weft',
    weavingDays: '12–16 days per sari',
    signatureMotif: 'Asharfi (gold coin), peacock & tissue pallu',
    artisanName: 'Kailashnath Koli',
    artisanRole: 'Master loom technician & tissue specialist',
    artisanBio:
      'In a sunlit stone workshop overlooking Chanderi’s medieval ramparts, Kailashnath tunes delicate silk-zari warps to achieve the cluster’s prized translucent shimmer and crisp featherweight drape.',
    clusterLore:
      'Mentioned in royal chronicles since the 11th century, Chanderi flourished at the crossroads of Malwa and Bundelkhand trade routes. Local weavers prize three hallmarks—sheer texture, light weight, and glossy finish—produced by leaving raw silk warp threads undegummed alongside luminous metallic tissue wefts.',
    provenanceNote:
      'Direct collective purchase ensures over 60% of loom-gate value returns straight to participating weaver households.',
    primaryHex: '#631D28',
    accentHex: '#D1A95A',
  },
];

export function getWeaverProvenance(origin: string): WeaverProvenance {
  const normalized = origin.trim().toLowerCase();
  const matched = WEAVER_PROVENANCE_ARCHIVE.find(
    (entry) =>
      normalized.includes(entry.originKey) ||
      entry.originLabel.toLowerCase() === normalized
  );
  if (matched) return matched;

  return {
    originKey: 'partner-guild',
    originLabel: origin || 'Partner Weaving Cluster',
    cooperativeName: `${origin.split(',')[0].trim() || 'Artisan'} Handloom Collective`,
    region: origin || 'India',
    heritageMark: 'Direct Loom Partner',
    established: 'Verified Partner',
    familiesCount: 18,
    loomTechnique: 'Traditional small-batch handloom weaving',
    weavingDays: '10–18 days per sari',
    signatureMotif: 'Regional border & hand-finished pallu',
    artisanName: 'Cooperative Master Guild',
    artisanRole: 'Lead weaving household & quality archivist',
    artisanBio:
      'This piece is woven and finished by our verified regional partner guild, preserving heirloom threadwork while maintaining fair loom-gate compensation and small-batch quality.',
    clusterLore:
      'Each partner cluster in the KARUJA SAREE EMPORIUM archive brings distinct regional tensioning, border geometry, and finishing traditions shaped by local climate and cultural ceremonies passed across generations.',
    provenanceNote:
      'Direct-cluster sourcing documentation and care instructions are enclosed with every dispatched sari.',
    primaryHex: '#7A232E',
    accentHex: '#C79F56',
  };
}
