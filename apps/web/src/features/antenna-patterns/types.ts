export type DiagramType = "ADI" | "ENV" | "Basic";

export interface RadiationDataPoint {
  angle: number;
  attenuation: number;
}

export interface MsiParseResult {
  name: string;
  make: string;
  frequency: string;
  gain: number;
  gainUnit: "dBi" | "dBd";
  tilt: string;
  comment: string;
  horizontalPattern: RadiationDataPoint[];
  verticalPattern: RadiationDataPoint[];
}

export interface AntennaPattern {
  id: string;
  hidden: boolean;
  creationDate: string;
  patternName: string;
  diagramType: DiagramType;
  antennaModel: string;
  bandMHz: string;
  frequencyMHz: string;
  gainDbi: number;
  electricTiltExtracted: string;
  electricTiltCalc: string;
  patternCreator: string;
  originalFileName: string;
  channelType: string;
  version: string;
  comments: string;
  horizontalPattern?: RadiationDataPoint[];
  verticalPattern?: RadiationDataPoint[];
}
