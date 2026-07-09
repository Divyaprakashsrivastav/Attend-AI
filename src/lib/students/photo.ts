export function getStudentPhotoUrl(name: string, seed?: string): string {
  const encoded = encodeURIComponent(name.replace(/\s+/g, "+"));
  const background = seed
    ? [...seed].reduce((acc, char) => acc + char.charCodeAt(0), 0) % 360
    : 262;

  return `https://ui-avatars.com/api/?name=${encoded}&background=${background}&color=fff&size=128&bold=true`;
}
