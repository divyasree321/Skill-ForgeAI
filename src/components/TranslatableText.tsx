import React from 'react';

interface TranslatableTextProps {
  text: string;
  t: any;
}

export const TranslatableText: React.FC<TranslatableTextProps> = ({ text, t }) => {
  const [translated, setTranslated] = React.useState(text);

  React.useEffect(() => {
    let isMounted = true;
    if (!text || !t) return;
    
    t(text).then((res: string) => {
      if (isMounted) setTranslated(res);
    });
    
    return () => { isMounted = false; };
  }, [text, t]);

  return <>{translated}</>;
};
