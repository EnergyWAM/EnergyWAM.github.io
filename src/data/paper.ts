import tables from './tables.json';

const scoreOf = (key: 'nav' | 'hug') => {
  const table = tables[key];
  const ours = table.groups.flatMap(group => group.rows).find(row => row[0] === 'EnergyWAM (Ours)')!;
  return ours[table.scoreIndex];
};

export interface PaperInfo {
  title: string;
  description: string;
  authors: {name: string; institution: number; corresponding?: boolean}[];
  affiliations: string[];
  abstract: string;
  method: string;
  links: Partial<Record<'arXiv' | 'Code' | 'Models', string>>;
}
export const paper: PaperInfo = {
  title: 'EnergyWAM: JEPA-Based World Action Modeling with Spatiotemporal Planning Potentials for Autonomous Driving',
  description: `EnergyWAM is a JEPA-based world action model with spatiotemporal planning potentials, achieving ${scoreOf('nav')} EPDMS on NAVSIM v2 and ${scoreOf('hug')} zero-shot closed-loop HD on HUGSIM.`,
  authors: [
    {name:'Yulong Bai',institution:1},
    {name:'Jiatong Du',institution:1},
    {name:'Xiao Chen',institution:1},
    {name:'Hui Sun',institution:2},
    {name:'Qian Zhang',institution:2},
    {name:'Yanjun Huang',institution:1,corresponding:true}
  ],
  affiliations:['Tongji University','Horizon Robotics'],
  abstract:'World action models unify scene prediction and ego-motion planning. While scene prediction describes how the spatial layout of the environment will change, planning also requires anticipating how those changes will shape the ego vehicle’s motion choices. We present EnergyWAM, which uses continuous-valued spatiotemporal planning potentials to represent this spatial influence and a joint-embedding predictive architecture to model scene evolution in visual latent space. Current obstacle and lane potentials provide dense supervision for an energy context inferred from historical multi-view images and driving conditions. Conditioned on this context and trained with truncated joint rollouts that expose the model to its own intermediate predictions, EnergyWAM jointly generates future obstacle potentials, visual latents, and ego trajectories, while feeding learned energy features back through cross-attention and channel modulation to guide both visual prediction and motion planning. EnergyWAM achieves an Extended Predictive Driver Model Score of 92.1 on NAVSIM v2 and a zero-shot closed-loop driving score of 0.4664 across 436 scenarios on HUGSIM. Ablation studies further demonstrate that integrating energy prediction and feedback into world action models and adopting truncated joint rollout training improve planning performance on both benchmarks.',
  // Concise overview of the EnergyWAM architecture and two-stage training.
  method:'EnergyWAM builds on a JEPA-based multi-view visual backbone to encode historical observations into visual context and uses driving-conditioned spatial queries—supervised by current obstacle and lane potentials—to extract a reusable energy context. Inside the 12-block Joint Energy, Visual, and Action (EVA) Flow Predictor, the energy stream reads cross-stream context and feeds updated energy features back via cross-attention and channel modulation to jointly denoise future visual latents, obstacle potentials, and ego trajectories. Training proceeds in two stages: Stage 1 aligns visual and energy representations with continuous-time flow interpolation, and Stage 2 activates the action stream under truncated joint rollouts aligned to four-step inference.',
  links: {
    Code: 'https://github.com/EnergyWAM/EnergyWAM'
  }
};
export const citation = [
  '@misc{energywam,',
  '  title  = {{EnergyWAM}: {JEPA}-Based World Action Modeling with Spatiotemporal Planning Potentials for Autonomous Driving},',
  '  author = {'+paper.authors.map(a=>a.name).join(' and ')+'},',
  '  year   = {2027},',
  '  url    = {https://energywam.github.io}',
  '}'
].join('\n');
