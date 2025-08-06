import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { MindARThree } from 'https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image-three.prod.js';

const loadGLTF = (path) => {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(path, (gltf) => resolve(gltf), undefined, (error) => reject(error));
  });
};

function getAutoScale(model, targetSize = 1.0) {
  const box = new THREE.Box3().setFromObject(model.scene);
  const size = new THREE.Vector3();
  box.getSize(size);
  const maxDimension = Math.max(size.x, size.y, size.z);
  const scale = targetSize / maxDimension;
  return scale;
}

function setupModel(model, autoScale = true, fixedScale = 0.2) {
  const wrapper = new THREE.Group();

  const scale = autoScale ? getAutoScale(model, 1.0) : fixedScale;
  model.scene.scale.set(scale, scale, scale);
  wrapper.add(model.scene);

  wrapper.rotation.x = -Math.PI / 2;
  wrapper.rotation.z = Math.PI;

  const box = new THREE.Box3().setFromObject(wrapper);
  const center = new THREE.Vector3();
  box.getCenter(center);
  wrapper.position.set(-center.x, -box.min.y, -center.z);

  return wrapper;
}

document.addEventListener('DOMContentLoaded', () => {
  const start = async () => {
    const mindARInstance = new MindARThree({
      container: document.querySelector("#ar-container"),
      imageTargetSrc: './mind/targets1.mind',
      maxTrack: 3,
      filterMinCF: 0.0001,
      filterBeta: 0.01
    });

    const { renderer, scene, camera } = mindARInstance;

    const light = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
    scene.add(light);

    // สร้างกล่องข้อความสำหรับแสดงข้อมูล
    const infoBox = document.createElement('div');
    infoBox.style.position = 'absolute';
    infoBox.style.bottom = '20px';
    infoBox.style.left = '50%';
    infoBox.style.transform = 'translateX(-50%)';
    infoBox.style.padding = '15px 25px';
    infoBox.style.background = 'rgba(0,0,0,0.7)';
    infoBox.style.color = '#fff';
    infoBox.style.fontSize = '22px';
    infoBox.style.borderRadius = '12px';
    infoBox.style.fontFamily = 'Arial, sans-serif';
    infoBox.style.textAlign = 'center';
    infoBox.style.maxWidth = '90vw';
    infoBox.style.userSelect = 'none';
    infoBox.innerText = 'กรุณาสแกนภาพเพื่อดูสินค้า';
    document.body.appendChild(infoBox);

    // ฟังก์ชันพูดข้อความ (text-to-speech)
    const speakText = (text) => {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'th-TH';
      window.speechSynthesis.speak(utter);
    };

    try {
      const chair = setupModel(await loadGLTF('./mo/Chair.glb'));
      const dining = setupModel(await loadGLTF('./mo/Dining.glb'));
      const office = setupModel(await loadGLTF('./mo/Office.glb'));

      const chairAnchor = mindARInstance.addAnchor(0);
      chairAnchor.group.add(chair);

      const diningAnchor = mindARInstance.addAnchor(1);
      diningAnchor.group.add(dining);

      const officeAnchor = mindARInstance.addAnchor(2);
      officeAnchor.group.add(office);

      const anchors = [
        { anchor: chairAnchor, name: 'เก้าอี้ไม้พาเลท', description: 'เก้าอี้ไม้พาเลท เหมาะสำหรับใช้งานในบ้านและร้านกาแฟ' },
        { anchor: diningAnchor, name: 'โต๊ะอาหารไม้พาเลท', description: 'โต๊ะอาหารไม้พาเลท ดีไซน์สวย ทนทาน เหมาะสำหรับครอบครัว' },
        { anchor: officeAnchor, name: 'โต๊ะทำงานไม้พาเลท', description: 'โต๊ะทำงานไม้พาเลท ดีไซน์เรียบง่าย พร้อมใช้งานสำหรับสำนักงาน' }
      ];

      anchors.forEach(({ anchor, name, description }) => {
        anchor.onTargetFound = () => {
          infoBox.innerText = `${name}\n\n${description}`;
          speakText(name + '. ' + description);
        };
        anchor.onTargetLost = () => {
          infoBox.innerText = 'กรุณาสแกนภาพเพื่อดูสินค้า';
          window.speechSynthesis.cancel();
        };
      });

      await mindARInstance.start();

      renderer.setAnimationLoop(() => {
        renderer.render(scene, camera);
      });

    } catch (error) {
      console.error('❌ Error loading models:', error);
      infoBox.innerText = 'เกิดข้อผิดพลาดในการโหลดข้อมูล';
    }
  };

  start();
});
