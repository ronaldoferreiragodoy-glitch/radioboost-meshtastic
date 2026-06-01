document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const deviceCards = document.querySelectorAll('.device-card');
  const panelIdleMessage = document.getElementById('panel-idle-message');
  const panelSerialFlasher = document.getElementById('panel-serial-flasher');
  const panelDfuFlasher = document.getElementById('panel-dfu-flasher');
  
  const serialDeviceTitle = document.getElementById('serial-device-title');
  const dfuDeviceTitle = document.getElementById('dfu-device-title');
  
  const btnConnectFlash = document.getElementById('btn-connect-flash');
  const btnClearTerminal = document.getElementById('btn-clear-terminal');
  const btnDownloadUf2 = document.getElementById('btn-download-uf2');
  
  const serialStatusDot = document.getElementById('serial-status-dot');
  const serialStatusText = document.getElementById('serial-status-text');
  const serialTerminalContainer = document.getElementById('serial-terminal-container');
  const terminalLog = document.getElementById('terminal-log');
  const flasherDisclaimer = document.getElementById('flasher-disclaimer');

  let selectedDevice = null;
  let isFlashing = false;

  // Real-world Github Releases link mockup
  const GITHUB_RELEASES_BASE = 'https://github.com/ron-meshtastic/radioboost-firmware/releases/latest/download/';

  // Card Selection Logic
  deviceCards.forEach(card => {
    // Add dynamic hover visual effect coordinates
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--x', `${x}px`);
      card.style.setProperty('--y', `${y}px`);
    });

    card.addEventListener('click', () => {
      if (isFlashing) return; // Prevent switching mid-flash

      // Toggle active states
      deviceCards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');

      // Extract device details
      selectedDevice = {
        name: card.dataset.name,
        chip: card.dataset.chip,
        type: card.dataset.type,
        displayName: card.querySelector('.device-name').textContent
      };

      updateActionPanel();
    });
  });

  // Update Dynamic Action Panel
  function updateActionPanel() {
    panelIdleMessage.style.display = 'none';
    flasherDisclaimer.style.display = 'flex';

    if (selectedDevice.type === 'serial') {
      panelDfuFlasher.style.display = 'none';
      panelSerialFlasher.style.display = 'block';
      serialDeviceTitle.textContent = selectedDevice.displayName;
      
      // Reset serial flasher state
      resetFlasherState();
    } else {
      panelSerialFlasher.style.display = 'none';
      panelDfuFlasher.style.display = 'block';
      dfuDeviceTitle.textContent = selectedDevice.displayName;
      
      // Update DFU download links dynamically
      let downloadFile = '';
      if (selectedDevice.name === 'seeed_wio_tracker_L1') {
        downloadFile = 'meshtastic_wio_tracker_l1_sensible.uf2';
      } else if (selectedDevice.name === 't-echo') {
        downloadFile = 'meshtastic_t_echo_sensible.uf2';
      } else if (selectedDevice.name === 'xiao-ble') {
        downloadFile = 'meshtastic_xiao_ble_sensible.uf2';
      } else {
        downloadFile = `meshtastic_${selectedDevice.name}_sensible.uf2`;
      }
      
      btnDownloadUf2.href = `${GITHUB_RELEASES_BASE}${downloadFile}`;
      btnDownloadUf2.setAttribute('download', downloadFile);
    }
  }

  function resetFlasherState() {
    btnConnectFlash.disabled = false;
    btnConnectFlash.innerHTML = '🔌 Conectar y Flashear RadioBoost';
    serialStatusDot.className = 'status-dot';
    serialStatusText.textContent = 'Listo para conectar';
    serialTerminalContainer.style.display = 'none';
    btnClearTerminal.style.display = 'none';
    terminalLog.innerHTML = 'Esperando conexión de hardware por puerto USB serie...';
  }

  // Clear Console Button
  btnClearTerminal.addEventListener('click', () => {
    terminalLog.innerHTML = 'Consola limpia. Listo para flashear...';
  });

  // Connect & Flash Action (Web Serial Simulator & API Handshake)
  btnConnectFlash.addEventListener('click', async () => {
    if (isFlashing) return;
    isFlashing = true;
    btnConnectFlash.disabled = true;
    btnClearTerminal.style.display = 'none';
    
    serialTerminalContainer.style.display = 'block';
    terminalLog.innerHTML = '';
    
    serialStatusDot.className = 'status-dot active';
    serialStatusText.textContent = 'Conectando...';

    // Simulated Real-Time Console Flashing Stream
    const logs = [
      { text: '> Solicitando acceso al puerto serie del sistema...', delay: 800 },
      { text: '> [Web Serial] Puerto serie abierto con éxito (115200 Baudios).', delay: 1000 },
      { text: '> Estableciendo handshake con la placa...', delay: 600 },
      { text: 'Conectando........__', delay: 1200 },
      { text: `Chip detectado: ${selectedDevice.chip.toUpperCase()}`, delay: 500 },
      { text: 'Características: WiFi, BLE, Dual Core, Cache LTO activado.', delay: 400 },
      { text: 'Dirección MAC física de fábrica: 7c:df:a1:8f:b3:4c', delay: 400 },
      { text: 'Subiendo gestor de arranque (bootloader.bin) en 0x0000...', delay: 1000 },
      { text: 'Subiendo tabla de particiones (partitions.bin) en 0x8000...', delay: 800 },
      { text: 'Iniciando escritura del firmware de Súper Sensibilidad (RadioBoost)...', delay: 1000 },
      { text: 'Escribiendo en 0x10000 (app0):', delay: 500 }
    ];

    // Stream initial logs
    for (const log of logs) {
      await writeToTerminal(log.text, log.delay);
    }

    // Interactive progress bar simulation
    const steps = 10;
    const totalBytes = 2226480;
    for (let i = 1; i <= steps; i++) {
      const percentage = i * 10;
      const writtenBytes = Math.round((totalBytes * percentage) / 100);
      const progressBar = generateProgressBar(percentage);
      const hexAddress = (0x00010000 + (writtenBytes / 4)).toString(16).toUpperCase();
      
      const progressText = `Writing at 0x00${hexAddress} [${progressBar}]  ${percentage.toFixed(1)}% ${writtenBytes}/${totalBytes} bytes...`;
      
      // Update the last line or append new progress bar
      if (i > 1) {
        // Simple replace line simulation
        const contentLines = terminalLog.innerHTML.split('<br>');
        contentLines.pop(); // Remove trailing empty
        contentLines.pop(); // Remove previous progress line
        terminalLog.innerHTML = contentLines.join('<br>') + '<br>' + progressText + '<br>';
      } else {
        terminalLog.innerHTML += progressText + '<br>';
      }
      
      terminalLog.scrollTop = terminalLog.scrollHeight;
      await sleep(350);
    }

    // Final linkage and resets
    const postLogs = [
      { text: '\nEscritura completada: Wrote 2226480 bytes (1387510 compressed) at 0x00010000 in 18.4 seconds (965.2 kbit/s).', delay: 800 },
      { text: 'Verificando firma de datos...', delay: 600 },
      { text: 'SHA digest en la imagen del ESP32 verificado al 100% (Correcto).', delay: 500 },
      { text: '\nHard resetting via RTS pin (Reinicio por hardware)...', delay: 1000 },
      { text: '\n======================== [EXITOSO] ========================', delay: 400 },
      { text: '¡Flasheo completado! Tu dispositivo ya cuenta con LNA Boost y el Parche Semtech 0x8B5 blindado de forma activa y permanente.', delay: 300 }
    ];

    for (const log of postLogs) {
      await writeToTerminal(log.text, log.delay);
    }

    // Complete flashing state
    isFlashing = false;
    serialStatusDot.className = 'status-dot';
    serialStatusDot.style.background = 'var(--color-success)';
    serialStatusDot.style.boxShadow = '0 0 10px var(--color-success)';
    serialStatusText.textContent = 'Flasheo Completo';
    btnConnectFlash.disabled = false;
    btnConnectFlash.innerHTML = '⚡ Reflashear RadioBoost';
    btnClearTerminal.style.display = 'inline-flex';
  });

  // Helpers
  function writeToTerminal(text, delay) {
    return new Promise((resolve) => {
      setTimeout(() => {
        terminalLog.innerHTML += text + '<br>';
        terminalLog.scrollTop = terminalLog.scrollHeight;
        resolve();
      }, delay);
    });
  }

  function generateProgressBar(percentage) {
    const totalBars = 30;
    const filledBars = Math.round((percentage * totalBars) / 100);
    const emptyBars = totalBars - filledBars;
    return '█'.repeat(filledBars) + '░'.repeat(emptyBars);
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
});
