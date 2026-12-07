import {Composition} from 'remotion';
import {TestLab25D} from './TestLab25D';
import {HeroCityTest} from './scenes/HeroCityTest';
import {EngineTest} from './scenes/EngineTest';
import {ValleyTest} from './scenes/ValleyTest';
import {Valley45} from './scenes/Valley45';
import {WalkPhysicsTest} from './scenes/WalkPhysicsTest';
import {StageLightTest} from './scenes/StageLightTest';
import {WeaponDelinkTest} from './scenes/WeaponDelinkTest';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TestLab25D"
        component={TestLab25D}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="HeroCityTest"
        component={HeroCityTest}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="EngineTest"
        component={EngineTest}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ValleyTest"
        component={ValleyTest}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Valley45"
        component={Valley45}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="WalkPhysicsTest"
        component={WalkPhysicsTest}
        durationInFrames={120}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{showDebugHud: true}}
      />
      <Composition
        id="StageLightTest"
        component={StageLightTest}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{showDebugHud: true}}
      />
      <Composition
        id="WeaponDelinkTest"
        component={WeaponDelinkTest}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{showDebugHud: false}}
      />
    </>
  );
};