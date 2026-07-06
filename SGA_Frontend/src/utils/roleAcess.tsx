
export default function roleAcess(role: string,
    children1: React.ReactNode,
    children2?: React.ReactNode,
    children3?: React.ReactNode) {

    if (role == "1") {
        return children1;
    } else if (role == "2") {
        return children2 || null;
    } else if (role == "3") {
        return children3 || null;
    } else {
        return null;
    }
}
