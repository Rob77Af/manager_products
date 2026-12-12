import GraphicStyleWorkbench from "@/components/graphic-style-workbench";

export default function GraphicStudioPage() {
  return (
    <GraphicStyleWorkbench
      // Como a Sidebar no mobile tem um header sticky de ~57px, isso evita sobreposição no celular:
      className="!min-h-[calc(100vh-57px)] md:!min-h-screen"
    />
  );
}