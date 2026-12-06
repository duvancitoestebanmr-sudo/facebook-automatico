import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// WebGL needs the ANGLE backend to render 3D on Windows
Config.setChromiumOpenGlRenderer("angle");
