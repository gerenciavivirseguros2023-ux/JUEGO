"""Empaqueta la versión autónoma para una actividad SCORM 1.2."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

folder = Path("dist-single")
manifest = """<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="PREVIVA4" version="1.0" xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"
 xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2">
 <metadata><schema>ADL SCORM</schema><schemaversion>1.2</schemaversion></metadata>
 <organizations default="VS">
  <organization identifier="VS"><title>Previva · Vivir Seguros</title>
   <item identifier="MISIONES" identifierref="JUEGO"><title>Prevención y protección en ocho sectores</title></item>
  </organization>
 </organizations>
 <resources><resource identifier="JUEGO" type="webcontent" adlcp:scormtype="sco" href="index.html"><file href="index.html"/></resource></resources>
</manifest>"""
with ZipFile(folder / "Previva-Moodle.zip", "w", ZIP_DEFLATED) as package:
    package.writestr("imsmanifest.xml", manifest)
    package.write(folder / "Previva-Prueba.html", "index.html")
