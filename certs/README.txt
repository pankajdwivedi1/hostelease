Place UIDAI's official public certificate file(s) (.cer, .crt, or .pem) in this folder.

Official Download Page (Build with Us -> Developer Section -> Data and Downloads):
https://uidai.gov.in/en/data-and-download
Look under: "UIDAI Certificates Details -> Offline e-KYC public key certificates"
(for validating the digital signature of Aadhaar Paperless Offline e-KYC and Secure QR Code)

Certificates Installed in This Folder (7 official UIDAI RSA-2048 public keys):

A) Newer Numeric Secure QR / Offline e-KYC (e-Aadhaar PDF & mAadhaar):
1. uidai_offline_publickey_2026.cer (Valid: 03 Feb 2026 -> 03 Feb 2029 - active current key)
   https://backend.uidai.gov.in/get/files/media/document/2026-07/uidai_offline_publickey_2026.cer
   SHA-256: E0:30:4B:9E:61:EE:36:40:EC:DD:AE:2D:B4:B6:17:F2:E2:67:8F:57:DB:C2:82:6C:2F:86:AC:5C:04:F2:77:DF

2. uidai_offline_publickey_17022026.cer (Valid: 21 Feb 2024 -> 16 Feb 2026)
   https://backend.uidai.gov.in/get/files/media/document/2026-07/uidai_offline_publickey_17022026.cer
   SHA-256: 00:57:3C:69:2C:F0:4F:BE:E1:13:AE:5F:D5:2F:2A:65:4D:36:1B:F8:EE:4D:06:C4:60:08:90:6B:36:DF:81:69

3. uidai_offline_publickey_26022021.cer (Valid: 26 Feb 2021 -> 27 Feb 2024)
   https://backend.uidai.gov.in/get/files/media/document/2026-07/uidai_offline_publickey_26022021.cer
   SHA-256: E0:F0:F8:69:D3:2E:FC:7E:80:FA:E2:22:37:17:A5:6D:CF:8B:61:6F:82:0B:54:2A:49:E5:BD:5A:BF:1C:0F:7D

4. uidai_offline_publickey_29032019.cer (Valid: 15 Mar 2019 -> 28 Feb 2021)
   https://backend.uidai.gov.in/get/files/media/document/2026-07/uidai_offline_publickey_29032019.cer
   SHA-256: E0:F5:59:6D:2C:48:E1:9F:9C:C1:84:BC:CD:E7:12:9E:2D:89:87:F9:05:C7:3B:87:D1:85:1C:35:C6:22:D8:52

5. uidai_offline_publickey_26022019.cer (Valid: 27 Apr 2017 -> 09 Apr 2019)
   https://backend.uidai.gov.in/get/files/media/document/2026-07/uidai_offline_publickey_26022019.cer
   SHA-256: 35:57:5C:63:C7:21:06:E8:03:51:10:04:F9:4B:FD:A5:49:52:B2:CF:21:84:C3:CE:1A:AD:61:F1:96:4C:58:D0

B) Signed Older <QPDB .../> Secure QR Code (older printed Aadhaar / PVC cards):
6. uidai_12_06_18_cer.cer (Valid: 08 Jun 2018 -> 07 Jun 2021)
   https://backend.uidai.gov.in/get/files/media/document/2026-07/uidai_12_06_18_cer.cer
   SHA-256: 49:E2:98:53:22:43:CE:28:E2:63:3A:7E:4F:40:3D:9C:A7:8C:BF:DA:8B:3B:BD:E7:03:24:83:72:73:BA:4D:31

7. uidai_prod_cdup.cer (Valid: 08 Jun 2017 -> 07 Jun 2020)
   https://backend.uidai.gov.in/get/files/media/document/2026-07/uidai_prod_cdup.cer
   SHA-256: FC:F3:1A:3F:89:21:16:15:EB:D5:D4:49:AC:33:D8:D3:81:F6:54:D2:E2:D1:50:37:D5:CC:8D:4A:EB:72:F8:36

Notes:
- Avoid uidai_auth_prod.cer, staging, preprod, or third-party AUA certs (e.g. hcl-aua) -- those are NOT UIDAI QR signing certificates.
- Do NOT commit private keys here. Only UIDAI's public certificate (.cer / .crt / .pem) belongs in this folder.
- Keep current and historical UIDAI public certificates here so both new e-Aadhaar PDFs and older signed Aadhaar cards verify cleanly.
- Alternatively, you can supply one or more PEM certificates via the Railway environment variable `UIDAI_PUBLIC_CERTS_PEM` (concatenated PEM blocks) without storing files on disk.
- Reminder: Check https://uidai.gov.in/en/data-and-download before 03 Feb 2029 for the next rotated certificate.
