// 1. Sidebar Handle
let list = document.querySelectorAll(".navigation li");
function activeLink() {
    list.forEach((item) => item.classList.remove("hovered"));
    this.classList.add("hovered");
}
list.forEach((item) => item.addEventListener("mouseover", activeLink));

let toggle = document.querySelector(".toggle");
let navigation = document.querySelector(".navigation");
let main = document.querySelector(".main");

if (toggle) {
    toggle.onclick = function () {
        navigation.classList.toggle("active");
        main.classList.toggle("active");
    };
}

// 2. Navigasi Section
function showSection(sectionId) {
    const sections = ['formSection', 'recapSection'];
    sections.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = (id === sectionId) ? 'block' : 'none';
    });
    if (window.innerWidth <= 480) {
        navigation.classList.remove("active");
        main.classList.remove("active");
    }
}

// 3. Logika Storage & Rendering
const monitoringForm = document.getElementById('monitoringForm');
const verticalContainer = document.getElementById('verticalRecapContainer');
let allReports = JSON.parse(localStorage.getItem('it_monitoring_db')) || [];

function renderAllReports() {
    verticalContainer.innerHTML = ''; 
    const labels = [
        "Tanggal Input", "Jaringan Lokal & Roaming", "Status AP & Switch", 
        "MRTG Internet", "Device Login & Performance", "PABX Telephone", 
        "CCTV Status", "UPS Health", "FO Log Power FO", "License Powerpro", 
        "Proxmox Summary", "Database Powerpro Backup", "Status Syron", 
        "Printer & PC Cleaning", "Reconcile Status", "Update Tanggal Syron"
    ];

    allReports.forEach((report, index) => {
        let reportCard = document.createElement('div');
        reportCard.className = 'vertical-report-card';

        let tableHTML = `
            <div class="report-header">
                <span>Laporan: ${report.f1}</span>
                <button class="btn-delete" onclick="deleteReport(${index})">Hapus</button>
            </div>
            <table class="table-vertical">
                <tbody>`;

        for (let i = 1; i <= 16; i++) {
            let val = report['f' + i];
            let statusClass = "";
            let lowerVal = val ? val.toLowerCase() : "";
            if (lowerVal === 'online' || lowerVal === 'aktif') statusClass = 'status online';
            else if (lowerVal === 'offline' || lowerVal === 'mati') statusClass = 'status offline';

            tableHTML += `
                <tr>
                    <td class="label-col">${labels[i-1]}</td>
                    <td class="value-col"><span class="${statusClass}">${val}</span></td>
                </tr>`;
        }
        tableHTML += `</tbody></table>`;
        reportCard.innerHTML = tableHTML;
        verticalContainer.appendChild(reportCard);
    });
}

// 4. Submit Form (Updated with SweetAlert2)
if (monitoringForm) {
    monitoringForm.addEventListener('submit', function (e) {
        e.preventDefault();
        let newReport = {};
        for (let i = 1; i <= 16; i++) {
            newReport['f' + i] = document.getElementById('f' + i).value;
        }
        allReports.unshift(newReport);
        localStorage.setItem('it_monitoring_db', JSON.stringify(allReports));

        // Popup Berhasil Simpan
        Swal.fire({
            title: 'Berhasil!',
            text: 'Laporan IT Monitoring telah disimpan.',
            icon: 'success',
            confirmButtonColor: '#2a2185',
            timer: 1500
        });

        monitoringForm.reset();
        renderAllReports();
        showSection('recapSection');
    });
}

// Fungsi Hapus (Updated with SweetAlert2)
function deleteReport(index) {
    Swal.fire({
        title: 'Hapus Laporan?',
        text: "Data yang dihapus tidak dapat dikembalikan!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#eb1c1c',
        cancelButtonColor: '#2a2185',
        confirmButtonText: 'Ya, Hapus!',
        cancelButtonText: 'Batal'
    }).then((result) => {
        if (result.isConfirmed) {
            allReports.splice(index, 1);
            localStorage.setItem('it_monitoring_db', JSON.stringify(allReports));
            renderAllReports();
            
            Swal.fire({
                title: 'Terhapus!',
                text: 'Laporan berhasil dihapus.',
                icon: 'success',
                timer: 1000,
                showConfirmButton: false
            });
        }
    });
}

// 5. Filter Fungsi (Updated with SweetAlert2)
function filterLaporan() {
    let inputDate = document.getElementById("searchInput").value; 
    let cards = document.getElementsByClassName("vertical-report-card");
    let found = false;

    for (let i = 0; i < cards.length; i++) {
        let headerText = cards[i].querySelector(".report-header span").textContent;
        if (!inputDate || headerText.includes(inputDate)) {
            cards[i].style.display = "";
            found = true;
        } else {
            cards[i].style.display = "none";
        }
    }

    if (!found && inputDate) {
        Swal.fire({
            title: 'Tidak Ditemukan',
            text: `Data untuk tanggal ${inputDate} tidak tersedia.`,
            icon: 'info',
            confirmButtonColor: '#2a2185'
        });
    }
}


// 6. FUNGSI DOWNLOAD PDF (Filter Aware)
function downloadPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('p', 'mm', 'a4');
    
    const cards = Array.from(document.querySelectorAll(".vertical-report-card"))
                       .filter(card => card.style.display !== "none");

    if (cards.length === 0) {
        return Swal.fire({
            title: 'Gagal Download',
            text: 'Tidak ada data yang difilter untuk diunduh.',
            icon: 'error',
            confirmButtonColor: '#2a2185'
        });
    }

    doc.setFontSize(16);
    doc.text("REKAP MONITORING IT", 105, 15, { align: "center" });
    
    let currentY = 25;

    cards.forEach((card, index) => {
        if (currentY > 240) {
            doc.addPage();
            currentY = 20;
        }

        const reportTitle = card.querySelector(".report-header span").innerText;
        doc.setFontSize(12);
        doc.setTextColor(40);
        doc.text(reportTitle, 14, currentY);

        const rows = Array.from(card.querySelectorAll("table tr")).map(tr => {
            return [tr.querySelector(".label-col").innerText, tr.querySelector(".value-col").innerText];
        });

        doc.autoTable({
            startY: currentY + 2,
            head: [['Parameter', 'Status']],
            body: rows,
            theme: 'grid',
            headStyles: { fillColor: [42, 33, 133] },
            styles: { fontSize: 8 },
            margin: { left: 14, right: 14 }
        });

        currentY = doc.lastAutoTable.finalY + 15;
    });

    doc.save(`Rekap_Monitoring_${new Date().toLocaleDateString()}.pdf`);
}

document.addEventListener('DOMContentLoaded', renderAllReports);