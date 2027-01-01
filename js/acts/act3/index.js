// BYODC — Act 3: "Build Your Own Chip".
// The ladder: grow one crystal → print with light → choose a die size → package a die → sort by speed.
// You have one perfect cell; the miracle is printing billions at once, with light.
import { step1 } from './step1.js';
import { step2 } from './step2.js';
import { step3 } from './step3.js';
import { step4 } from './step4.js';
import { step5 } from './step5.js';

export const ACT3_BASE_COST = 0.000001544;   // everything through Act 2 (COST_MODEL.md)

export const ACT3 = [
  {
    id: 'ingot',
    title: 'How do you grow an ultra-pure silicon crystal with atom-level precision?',
    costDelta: 120,
    inventory: 'a polished 300 mm wafer',
    numbers: {
      text: [
        `The method you just used is named after Jan Czochralski, and it began with an accident. In 1916 he dipped his pen into molten tin instead of his inkwell, and a thin thread came up with it: a single crystal.`,
        { ladder: [
          `In 1916, his first crystals were thin threads of tin.`,
          `In 1948, Gordon Teal at Bell Labs pulled germanium crystals the same way, the material of the first transistors.`,
          `Today the same method grows silicon crystals 300 mm across and more than 250 kg.`,
        ] },
      ],
      working: [
        `Czochralski was working in a laboratory of the AEG electrical company in Berlin, studying how fast metals crystallise. The story goes that he dipped his pen into a crucible (a heat-proof pot) of molten tin while writing up his notes. He then replaced the pen with a fine glass tube, so that he could grow crystals like it on purpose.`,
        `The melt you started from was nine nines pure (99.9999999% silicon), which means that only about one atom in every billion is something other than silicon. The silicon made for chips is often purer still, up to eleven nines, which is about one stray atom in every 100 billion.`,
        `Wikipedia's article on Czochralski, IEEE Spectrum and the Jan Czochralski website all tell the story of the pen dipped into molten tin in 1916. It is told as an anecdote, so its details are traditional rather than recorded at the time. He published the method in 1918.`,
        `Wikipedia says he replaced the nib with a capillary (a very fine tube). The Jan Czochralski website says he used a glass tube, and a clockwork motor in place of his hand, so that he could control how fast the crystal was pulled.`,
        `Wikipedia's article on Czochralski and the Electrochemical Society's history of Teal's work both give 1948 for Teal's first germanium crystal at Bell Labs. Teal published the results in 1950.`,
        `The ingot in this step is 300 mm across and 1.6 m long. Its volume is π × 0.15 m × 0.15 m × 1.6 m ≈ 0.113 m³, and silicon weighs about 2,330 kg per m³, so the ingot weighs about 0.113 × 2,330 ≈ 263 kg, close to the 265 kg in the step. The Jan Czochralski website gives over 250 kg for modern silicon crystals, and a US patent gives 200 to 300 kg for crystals 300 to 400 mm across.`,
        `Each nine is a factor of ten. Nine nines (99.9999999%) leaves 0.0000001% for other atoms, which is 1 part in 1,000,000,000. Eleven nines (99.999999999%) leaves 1 part in 100,000,000,000.`,
        `SFA Oxford gives 9 to 11 nines for silicon made for chips, and Engineer Fix gives 10 to 11 nines. Silicon for solar panels is usually less pure, at about 6 to 9 nines.`,
      ],
    },
    premise: `A wafer is worth nothing until it carries trillions of transistors. In Act 1 it took you a whole step to build one. How do you put trillions onto a wafer when you cannot place even one by hand?`,
    cta: 'Fill the wafer ▸',
    run: step1,
  },
  {
    id: 'litho',
    title: 'How do you print billions of transistors at once?',
    costDelta: 19880,
    inventory: 'a wafer patterned, layer by layer',
    numbers: {
      text: [
        `Shorter light prints finer patterns, so the industry kept moving to shorter light.`,
        { ladder: [
          `Through the 1980s and into the 1990s, mercury lamps gave 436 and then 365 nanometres.`,
          `Lasers brought it to 248 nanometres in the 1990s, and to 193 in the 2000s. Chipmakers then used 193 for every new generation until 2019.`,
          `Since 2019, the finest layers of the newest chips have been printed with extreme ultraviolet light, at 13.5 nanometres.`,
        ] },
        `To make that light, the machine fires about 50,000 drops of molten tin a second and hits each one twice with a laser, turning it into a plasma nearly 90 times hotter than the surface of the Sun. One machine costs roughly $180 million or more.`,
      ],
      working: [
        `The newest form of photolithography is extreme ultraviolet (EUV) lithography. Every leading chip today, including the H100 and the A17 Pro from earlier acts, has its finest layers printed with it: about 20 to 25 layers on a 3 nm chip. The other layers are still printed with longer light, mostly 193 nanometres. The five steps are the simple version. Making them work at this scale took decades of engineering.`,
        `At 13.5 nanometres, air, glass and almost everything else absorb the light. So the light travels through a vacuum, lenses are replaced by mirrors, and the mask is a mirror with the pattern on it instead of a clear plate.`,
        `Each tin drop is smaller than the width of a hair. The first laser pulse flattens the drop, and the second turns it into a plasma of about 500,000 degrees, which gives off the 13.5 nanometre light.`,
        `Only one company in the world, ASML in the Netherlands, makes these machines. ASML put the newest version at about $380 million in 2024.`,
        `The finest printable detail is roughly a constant × the wavelength ÷ the numerical aperture of the optics (the Rayleigh rule). Shorter wavelength and wider optics both give finer detail, which is why the wavelength fell from 436 nm to 13.5 nm.`,
        `436 ÷ 13.5 ≈ 32, so today's EUV light is about 32 times shorter than the mercury-lamp light of the 1980s.`,
        `The mirrors are made of dozens of alternating layers of molybdenum and silicon, and each one reflects only about 70% of the EUV light, so very little of the light that is made reaches the wafer.`,
        `ASML's own page on its light source gives the 50,000 droplets a second, the two laser pulses and the plasma temperature of about 500,000 kelvin. The surface of the Sun is about 5,800 kelvin, and 500,000 ÷ 5,800 ≈ 86, so it is nearly 90 times hotter.`,
        `A tin drop is about 25 to 30 micrometres across, and a human hair is about 50 to 100 micrometres thick.`,
        `Reports in 2024 put a standard EUV machine (ASML's NXE series) at about €170 million, roughly $183 million, with prices varying by model. ASML told Reuters its High-NA EUV machine costs about $380 million.`,
        `TSMC began volume production with EUV in 2019, on its N7+ process.`,
      ],
    },
    premise: `Dust still lands on the wafer while it is printed, and a speck in the wrong place kills a chip. When you cut the wafer into the pieces that become chips, how big should each piece be?`,
    cta: 'Choose how big to cut ▸',
    run: step2,
  },
  {
    id: 'yield',
    title: 'Cost, Size and Yield',
    costDelta: 0,
    inventory: 'a wafer of tested dies',
    numbers: {
      text: [
        `A real fab on a mature process gets about one die-killing speck for every 10 cm² of wafer. Here are two real die sizes on a $20,000 wafer.`,
        { ladder: [
          `A die of about 1 cm², roughly the A17 Pro: about 640 fit and about 90% work, so the 580 good dies cost about $35 each.`,
          `A die of about 8 cm², roughly NVIDIA's H100: about 65 fit and about 45% work, so the 29 good dies cost about $690 each.`,
        ] },
        `The large die uses 8 times the silicon, and each good one costs 20 times as much.`,
      ],
      working: [
        `You used the formula cost per good die = wafer cost ÷ number of good dies (c = W ÷ G).`,
        `A common estimate of the dies on a wafer is π × d² ÷ (4 × A) − π × d ÷ √(2 × A), where d is the wafer's diameter and A is the die's area. The second part takes away the dies that hang over the round edge.`,
        `For d = 300 mm and A = 100 mm², that gives 706.9 − 66.6 ≈ 640 dies. For A = 800 mm², it gives 88.4 − 23.6 ≈ 65 dies.`,
        `The share of dies that work, the yield, is estimated as Y = e<sup>−D × A</sup>, where D is the number of die-killing specks per cm² and e ≈ 2.718. With D = 0.1, a 1 cm² die gives e<sup>−0.1</sup> ≈ 0.90, and an 8 cm² die gives e<sup>−0.8</sup> ≈ 0.45.`,
        `That leaves 640 × 0.905 ≈ 580 good small dies and 65 × 0.449 ≈ 29 good large dies.`,
        `The cost per good die is $20,000 ÷ 580 ≈ $35 for the small die and $20,000 ÷ 29 ≈ $690 for the large one. The ratio is 690 ÷ 35 ≈ 20, while the ratio of areas is 8 ÷ 1 = 8.`,
        `TSMC reported about 0.1 die-killing defects per cm² for its mature processes around 2020.`,
        `Reports of the 2024 price for a newest-process wafer range from $18,000 to $20,000. At $18,000, the two costs become about $31 and $620, and the large die still costs 20 times as much. The step's own wafer costs $20,000 too.`,
        `Two published measurements put the A17 Pro at 103 mm² and 114 mm², and NVIDIA gives the H100 as 814 mm². The H100 is printed on an older and cheaper process than the A17 Pro, so the box uses its size only, not its real cost.`,
        `Real specks tend to cluster, so fabs use models that give large dies a somewhat better yield than 45%. Large chips such as the H100 also switch off a faulty block instead of throwing the die away.`,
      ],
    },
    premise: `Every good die is still part of the wafer, connected to nothing. How does a bare square of silicon become something you can plug into a board?`,
    cta: 'Package the die ▸',
    run: step3,
  },
  {
    id: 'package',
    title: 'How do you package a chip?',
    costDelta: 750,
    inventory: 'a packaged chip',
    numbers: {
      text: [
        `For decades, packaging was the cheap last step of making a chip. For AI chips it has become one of the hardest.`,
        { ladder: [
          `In the third quarter of 2023, NVIDIA sold nearly half a million A100 and H100 GPUs, by one estimate.`,
          `Buyers still waited up to a year for a server with H100s in it.`,
          `Packaging was the limit: TSMC could package only about 11,000 wafers a month this way in 2023, for all its customers, and about 35,000 a month in 2024.`,
        ] },
        `So the step you just did by hand, with eight bumps, has become one of the most valuable in making an AI chip.`,
      ],
      working: [
        `NVIDIA's H100 is not a single die in its package. Its main die sits beside stacks of memory on a thin slice of silicon, all sealed in one package, so that numbers can move between them quickly. TSMC builds it with an advanced packaging method called CoWoS.`,
        `Packaging can also join several dies into one chip. Apple's M1 Ultra (2022) is two dies joined inside one package by more than 10,000 connections, enough that software treats the pair as a single chip.`,
        `Omdia, a research firm, estimated in November 2023 that NVIDIA sold nearly half a million A100 and H100 GPUs in the third quarter, and that servers with H100s in them took 36 to 52 weeks to arrive. TechInsights later estimated that NVIDIA shipped about 3.76 million data-centre GPUs of all kinds in 2023.`,
        `The Next Platform (October 2023) named CoWoS packaging capacity as the limit on how many H100s NVIDIA could make.`,
        `TrendForce, citing Morgan Stanley in 2023, put TSMC's CoWoS capacity at about 11,000 wafers a month. In December 2024 TrendForce reported that it had reached about 35,000 a month. TrendForce also reported that TSMC raised CoWoS prices for rush orders.`,
        `SemiAnalysis described the H100 package as its GPU die plus high-bandwidth memory stacks on TSMC's CoWoS, and said the GPU die itself was not what limited production.`,
        `Apple's March 2022 announcement says the M1 Ultra's UltraFusion connects two M1 Max dies across more than 10,000 signals, at 2.5 terabytes a second, so that software sees one chip. TechInsights judged the 10,000 figure to be conservative.`,
      ],
    },
    premise: `The rest of the tray is going down the same line. They came off the same wafer, printed from the same mask, so they should all be identical. Are they?`,
    cta: 'Test them ▸',
    run: step4,
  },
  {
    id: 'bin',
    title: 'Why does the same chip sell at three prices?',
    costDelta: 920,
    inventory: 'chips graded and priced',
    numbers: {
      text: [
        `Chipmakers sort real chips the way you just did. In 2023 Intel added the Core i9-13900KS: the same chip as the $589 13900K, picked from the fastest. It was rated up to 6.0 GHz instead of 5.8, and sold for $699.`,
        `They also sort by how many blocks work. NVIDIA's full GH100 design has 144 blocks that do the processing.`,
        { ladder: [
          `The H100 SXM5, mounted on NVIDIA's server boards, switches on 132 of them.`,
          `The H100 PCIe, sold as a plug-in card, switches on 114.`,
        ] },
        `So binning rescues dies that a speck would otherwise have killed.`,
      ],
      working: [
        `Those blocks are called streaming multiprocessors. If a speck lands in one or a few of them, the die can still be sold with those blocks switched off.`,
        `Intel's recommended prices were $589 for the i9-13900K when it went on sale in October 2022 and $699 for the i9-13900KS when it went on sale on 12 January 2023. PC Perspective reported the $699 and the launch date, and reviews by Kowatek and Club386 give both prices. $699 − $589 = $110.`,
        `The 6.0 GHz of the KS is a short burst on one or two of its cores, not every core all the time. TechSpot and Club386 both report that the KS is also rated for more power (150 watts against 125 watts), so real binning sorts chips by power as well as by speed.`,
        `NVIDIA's own article on the Hopper design gives 144 streaming multiprocessors for the full GH100, 132 for the H100 SXM5 and 114 for the H100 PCIe. Hardware Cooling's report on the launch gives the same three numbers.`,
        `144 − 132 = 12 blocks are switched off on the SXM5, and 144 − 114 = 30 on the PCIe card.`,
        `NVIDIA does not say why the blocks are switched off. Hardware Cooling's report says it is for yield: so few dies of this size come out with no defect at all that a few blocks are left off from the start.`,
      ],
    },
    premise: null,
    cta: 'Finish Act 3 ▸',
    run: step5,
  },
];

const ico = inner => `<svg width="30" height="30" viewBox="0 0 34 34">${inner}</svg>`;
export const ACT3_SUMMARY = {
  eyebrow: 'ACT 3 COMPLETE',
  title: 'You made <em>a real chip</em>',
  sub: `A crystal grown from a seed, a pattern printed in light, the good dies counted,
    packaged and graded:`,
  items: [
    { nm: 'Polished 300 mm wafer', amt: '$120', icon: ico(`<rect x="14" y="4" width="6" height="26" rx="3" fill="var(--blue-soft)" stroke="var(--blue)" stroke-width="1.3"/><path d="M12 8 h10 M12 15 h10 M12 22 h10" stroke="var(--ink-soft)" stroke-width="1"/>`) },
    { nm: 'Printed on the newest process', amt: '$19,880', icon: ico(`<circle cx="17" cy="17" r="13" fill="var(--paper-high)" stroke="var(--ink)" stroke-width="1.3"/><path d="M9 11 h16 M9 17 h16 M9 23 h16 M11 9 v16 M17 9 v16 M23 9 v16" stroke="var(--blue)" stroke-width=".7"/>`) },
    { nm: 'Dies tested (yield), no extra cost', amt: '$0', icon: ico(`<circle cx="17" cy="17" r="13" fill="none" stroke="var(--ink)" stroke-width="1.3"/><rect x="10" y="10" width="6" height="6" fill="var(--blue-soft)" stroke="var(--blue)" stroke-width=".8"/><rect x="18" y="10" width="6" height="6" fill="var(--red-soft)" stroke="var(--red)" stroke-width=".8"/><rect x="10" y="18" width="6" height="6" fill="var(--blue-soft)" stroke="var(--blue)" stroke-width=".8"/><rect x="18" y="18" width="6" height="6" fill="var(--blue-soft)" stroke="var(--blue)" stroke-width=".8"/>`) },
    { nm: 'Packaged chip (CoWoS)', amt: '$750', icon: ico(`<rect x="7" y="11" width="20" height="14" rx="2" fill="var(--paper-high)" stroke="var(--ink)" stroke-width="1.3"/><path d="M11 11 v-4 M17 11 v-4 M23 11 v-4 M11 25 v4 M17 25 v4 M23 25 v4" stroke="var(--ink-soft)" stroke-width="1.2"/>`) },
    { nm: 'Final test and grading', amt: '$920', icon: ico(`<rect x="5" y="14" width="7" height="12" rx="1.5" fill="var(--paper-high)" stroke="var(--ink)" stroke-width="1.2"/><rect x="14" y="14" width="7" height="12" rx="1.5" fill="var(--paper-high)" stroke="var(--ink)" stroke-width="1.2"/><rect x="23" y="14" width="7" height="12" rx="1.5" fill="var(--paper-high)" stroke="var(--ink)" stroke-width="1.2"/><path d="M8.5 11 v-3 M17.5 11 v-3 M26.5 11 v-3" stroke="var(--ink-soft)" stroke-width="1.2"/><rect x="6.5" y="17" width="4" height="4" fill="var(--blue-soft)" stroke="var(--blue)" stroke-width=".8"/>`) },
  ],
  totalNote: ', one wafer on the newest process, and one chip from it packaged and tested',
  locked: { title: 'ACT 4 · Build Your Own GPU', note: 'now decide what an AI chip should be made of' },
  next: { label: 'Continue to Act 4 ▸' },
  debrief: {
    eyebrow: 'ACT 3 · DEBRIEF',
    title: 'Your own chip, <em>cleared</em>',
    paras: [
      `You grew a crystal from a seed, printed billions of transistors in flashes of light, chose a die size and counted the good dies, packaged a die face down onto its bumps, and sorted the chips by the speed each one tested at. <b>Every chip in a data centre is made this way.</b>`,
      `<em>Next: you can now make any design in silicon, and every square millimetre of die costs money. What should an AI chip fill it with?</em>`,
    ],
  },
};
